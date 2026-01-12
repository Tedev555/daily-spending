package repository

import (
	"context"
	"daily-spending-api/models"
	"fmt"
	"time"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

type TransactionRepository struct {
	db *pgxpool.Pool
}

func NewTransactionRepository(db *pgxpool.Pool) *TransactionRepository {
	return &TransactionRepository{db: db}
}

func (r *TransactionRepository) GetAll(ctx context.Context) ([]models.Transaction, error) {
	rows, err := r.db.Query(ctx, `
		SELECT id, type, amount, description, date, category, tags, account_id, created_at, updated_at
		FROM transactions
		ORDER BY date DESC, created_at DESC
	`)
	if err != nil {
		return nil, fmt.Errorf("failed to query transactions: %w", err)
	}
	defer rows.Close()

	var transactions []models.Transaction
	for rows.Next() {
		var t models.Transaction
		err := rows.Scan(
			&t.ID,
			&t.Type,
			&t.Amount,
			&t.Description,
			&t.Date,
			&t.Category,
			&t.Tags,
			&t.AccountID,
			&t.CreatedAt,
			&t.UpdatedAt,
		)
		if err != nil {
			return nil, fmt.Errorf("failed to scan transaction: %w", err)
		}
		transactions = append(transactions, t)
	}

	return transactions, rows.Err()
}

func (r *TransactionRepository) GetByID(ctx context.Context, id string) (*models.Transaction, error) {
	var t models.Transaction
	err := r.db.QueryRow(ctx, `
		SELECT id, type, amount, description, date, category, tags, account_id, created_at, updated_at
		FROM transactions
		WHERE id = $1
	`, id).Scan(
		&t.ID,
		&t.Type,
		&t.Amount,
		&t.Description,
		&t.Date,
		&t.Category,
		&t.Tags,
		&t.AccountID,
		&t.CreatedAt,
		&t.UpdatedAt,
	)

	if err == pgx.ErrNoRows {
		return nil, fmt.Errorf("transaction not found")
	}
	if err != nil {
		return nil, fmt.Errorf("failed to get transaction: %w", err)
	}

	return &t, nil
}

func (r *TransactionRepository) Create(ctx context.Context, req models.CreateTransactionRequest) (*models.Transaction, error) {
	date, err := time.Parse("2006-01-02", req.Date)
	if err != nil {
		return nil, fmt.Errorf("invalid date format: %w", err)
	}

	id := uuid.New().String()
	now := time.Now()

	var tags []string
	if req.Tags != nil {
		tags = req.Tags
	}

	txType := models.TransactionType(req.Type)

	var t models.Transaction
	err = r.db.QueryRow(ctx, `
		INSERT INTO transactions (id, type, amount, description, date, category, tags, account_id, created_at, updated_at)
		VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
		RETURNING id, type, amount, description, date, category, tags, account_id, created_at, updated_at
	`, id, txType, req.Amount, req.Description, date, req.Category, tags, req.AccountID, now, now).Scan(
		&t.ID,
		&t.Type,
		&t.Amount,
		&t.Description,
		&t.Date,
		&t.Category,
		&t.Tags,
		&t.AccountID,
		&t.CreatedAt,
		&t.UpdatedAt,
	)

	if err != nil {
		return nil, fmt.Errorf("failed to create transaction: %w", err)
	}

	return &t, nil
}

func (r *TransactionRepository) Update(ctx context.Context, id string, req models.UpdateTransactionRequest) (*models.Transaction, error) {
	date, err := time.Parse("2006-01-02", req.Date)
	if err != nil {
		return nil, fmt.Errorf("invalid date format: %w", err)
	}

	var tags []string
	if req.Tags != nil {
		tags = req.Tags
	}

	txType := models.TransactionType(req.Type)

	var t models.Transaction
	err = r.db.QueryRow(ctx, `
		UPDATE transactions
		SET type = $2, amount = $3, description = $4, date = $5, category = $6, tags = $7, account_id = $8, updated_at = CURRENT_TIMESTAMP
		WHERE id = $1
		RETURNING id, type, amount, description, date, category, tags, account_id, created_at, updated_at
	`, id, txType, req.Amount, req.Description, date, req.Category, tags, req.AccountID).Scan(
		&t.ID,
		&t.Type,
		&t.Amount,
		&t.Description,
		&t.Date,
		&t.Category,
		&t.Tags,
		&t.AccountID,
		&t.CreatedAt,
		&t.UpdatedAt,
	)

	if err == pgx.ErrNoRows {
		return nil, fmt.Errorf("transaction not found")
	}
	if err != nil {
		return nil, fmt.Errorf("failed to update transaction: %w", err)
	}

	return &t, nil
}

func (r *TransactionRepository) Delete(ctx context.Context, id string) error {
	result, err := r.db.Exec(ctx, "DELETE FROM transactions WHERE id = $1", id)

	if err != nil {
		return fmt.Errorf("failed to delete transaction: %w", err)
	}

	if result.RowsAffected() == 0 {
		return fmt.Errorf("transaction not found")
	}

	return nil
}

func (r *TransactionRepository) GetSummary(ctx context.Context) (*models.TransactionSummary, error) {
	var summary models.TransactionSummary
	err := r.db.QueryRow(ctx, `
		SELECT 
			COALESCE(SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END), 0) as total_income,
			COALESCE(SUM(CASE WHEN type = 'spending' THEN amount ELSE 0 END), 0) as total_spending
		FROM transactions
	`).Scan(&summary.TotalIncome, &summary.TotalSpending)

	if err != nil {
		return nil, fmt.Errorf("failed to get summary: %w", err)
	}

	summary.Balance = summary.TotalIncome - summary.TotalSpending
	return &summary, nil
}

