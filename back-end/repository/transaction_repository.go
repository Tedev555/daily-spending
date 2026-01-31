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
		SELECT 
			t.id, t.type, t.amount, t.description, t.date, t.category, t.tags, 
			t.account_id, a.currency, t.created_at, t.updated_at
		FROM transactions t
		LEFT JOIN accounts a ON t.account_id = a.id
		ORDER BY t.date DESC, t.created_at DESC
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
			&t.Currency,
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
		SELECT 
			t.id, t.type, t.amount, t.description, t.date, t.category, t.tags, 
			t.account_id, a.currency, t.created_at, t.updated_at
		FROM transactions t
		LEFT JOIN accounts a ON t.account_id = a.id
		WHERE t.id = $1
	`, id).Scan(
		&t.ID,
		&t.Type,
		&t.Amount,
		&t.Description,
		&t.Date,
		&t.Category,
		&t.Tags,
		&t.AccountID,
		&t.Currency,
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

	_, err = r.db.Exec(ctx, `
		INSERT INTO transactions (id, type, amount, description, date, category, tags, account_id, created_at, updated_at)
		VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
	`, id, txType, req.Amount, req.Description, date, req.Category, tags, req.AccountID, now, now)

	if err != nil {
		return nil, fmt.Errorf("failed to create transaction: %w", err)
	}

	// Fetch the created transaction with currency
	return r.GetByID(ctx, id)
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

	result, err := r.db.Exec(ctx, `
		UPDATE transactions
		SET type = $2, amount = $3, description = $4, date = $5, category = $6, tags = $7, account_id = $8, updated_at = CURRENT_TIMESTAMP
		WHERE id = $1
	`, id, txType, req.Amount, req.Description, date, req.Category, tags, req.AccountID)

	if err != nil {
		return nil, fmt.Errorf("failed to update transaction: %w", err)
	}

	if result.RowsAffected() == 0 {
		return nil, fmt.Errorf("transaction not found")
	}

	// Fetch the updated transaction with currency
	return r.GetByID(ctx, id)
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

func (r *TransactionRepository) GetSummary(ctx context.Context) (map[string]*models.TransactionSummary, error) {
	rows, err := r.db.Query(ctx, `
		SELECT 
			COALESCE(a.currency, 'USD') as currency,
			COALESCE(SUM(CASE WHEN t.type = 'income' THEN t.amount ELSE 0 END), 0) as total_income,
			COALESCE(SUM(CASE WHEN t.type = 'spending' THEN t.amount ELSE 0 END), 0) as total_spending
		FROM transactions t
		LEFT JOIN accounts a ON t.account_id = a.id
		GROUP BY COALESCE(a.currency, 'USD')
	`)
	if err != nil {
		return nil, fmt.Errorf("failed to query summary: %w", err)
	}
	defer rows.Close()

	summaries := make(map[string]*models.TransactionSummary)
	for rows.Next() {
		var summary models.TransactionSummary
		err := rows.Scan(
			&summary.Currency,
			&summary.TotalIncome,
			&summary.TotalSpending,
		)
		if err != nil {
			return nil, fmt.Errorf("failed to scan summary: %w", err)
		}
		summary.Balance = summary.TotalIncome - summary.TotalSpending
		summaries[summary.Currency] = &summary
	}

	if err = rows.Err(); err != nil {
		return nil, fmt.Errorf("failed to iterate summary rows: %w", err)
	}

	// If no transactions exist, return empty map
	return summaries, nil
}

// GetByDateRange retrieves transactions within a date range
func (r *TransactionRepository) GetByDateRange(ctx context.Context, startDate, endDate time.Time) ([]models.Transaction, error) {
	rows, err := r.db.Query(ctx, `
		SELECT 
			t.id, t.type, t.amount, t.description, t.date, t.category, t.tags, 
			t.account_id, a.currency, t.created_at, t.updated_at
		FROM transactions t
		LEFT JOIN accounts a ON t.account_id = a.id
		WHERE t.date >= $1 AND t.date <= $2
		ORDER BY t.date DESC, t.created_at DESC
	`, startDate, endDate)
	if err != nil {
		return nil, fmt.Errorf("failed to query transactions by date range: %w", err)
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
			&t.Currency,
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

// CategorySummary represents spending/income by category
type CategorySummary struct {
	Category string  `json:"category"`
	Spending float64 `json:"spending"`
	Income   float64 `json:"income"`
}

// GetCategorySummary retrieves spending and income grouped by category
func (r *TransactionRepository) GetCategorySummary(ctx context.Context, startDate, endDate time.Time) ([]CategorySummary, error) {
	rows, err := r.db.Query(ctx, `
		SELECT 
			COALESCE(t.category, 'Uncategorized') as category,
			COALESCE(SUM(CASE WHEN t.type = 'spending' THEN t.amount ELSE 0 END), 0) as spending,
			COALESCE(SUM(CASE WHEN t.type = 'income' THEN t.amount ELSE 0 END), 0) as income
		FROM transactions t
		WHERE t.date >= $1 AND t.date <= $2
		GROUP BY t.category
		ORDER BY spending DESC, income DESC
	`, startDate, endDate)
	if err != nil {
		return nil, fmt.Errorf("failed to query category summary: %w", err)
	}
	defer rows.Close()

	var summaries []CategorySummary
	for rows.Next() {
		var s CategorySummary
		err := rows.Scan(&s.Category, &s.Spending, &s.Income)
		if err != nil {
			return nil, fmt.Errorf("failed to scan category summary: %w", err)
		}
		summaries = append(summaries, s)
	}

	return summaries, rows.Err()
}

// MonthlyTrend represents aggregated data for a month
type MonthlyTrend struct {
	Month    string  `json:"month"`
	Income   float64 `json:"income"`
	Spending float64 `json:"spending"`
}

// GetMonthlyTrends retrieves monthly aggregated income and spending for the last N months
func (r *TransactionRepository) GetMonthlyTrends(ctx context.Context, months int) ([]MonthlyTrend, error) {
	rows, err := r.db.Query(ctx, `
		SELECT 
			TO_CHAR(t.date, 'YYYY-MM') as month,
			COALESCE(SUM(CASE WHEN t.type = 'income' THEN t.amount ELSE 0 END), 0) as income,
			COALESCE(SUM(CASE WHEN t.type = 'spending' THEN t.amount ELSE 0 END), 0) as spending
		FROM transactions t
		WHERE t.date >= DATE_TRUNC('month', CURRENT_DATE - INTERVAL '1 month' * $1)
		GROUP BY TO_CHAR(t.date, 'YYYY-MM')
		ORDER BY month ASC
	`, months)
	if err != nil {
		return nil, fmt.Errorf("failed to query monthly trends: %w", err)
	}
	defer rows.Close()

	var trends []MonthlyTrend
	for rows.Next() {
		var t MonthlyTrend
		err := rows.Scan(&t.Month, &t.Income, &t.Spending)
		if err != nil {
			return nil, fmt.Errorf("failed to scan monthly trend: %w", err)
		}
		trends = append(trends, t)
	}

	return trends, rows.Err()
}
