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

type AccountRepository struct {
	db *pgxpool.Pool
}

func NewAccountRepository(db *pgxpool.Pool) *AccountRepository {
	return &AccountRepository{db: db}
}

func (r *AccountRepository) GetAll(ctx context.Context) ([]models.Account, error) {
	rows, err := r.db.Query(ctx, `
		SELECT id, name, type, balance, currency, created_at, updated_at
		FROM accounts
		ORDER BY created_at DESC
	`)
	if err != nil {
		return nil, fmt.Errorf("failed to query accounts: %w", err)
	}
	defer rows.Close()

	var accounts []models.Account
	for rows.Next() {
		var a models.Account
		err := rows.Scan(
			&a.ID,
			&a.Name,
			&a.Type,
			&a.Balance,
			&a.Currency,
			&a.CreatedAt,
			&a.UpdatedAt,
		)
		if err != nil {
			return nil, fmt.Errorf("failed to scan account: %w", err)
		}
		accounts = append(accounts, a)
	}

	return accounts, rows.Err()
}

func (r *AccountRepository) GetByID(ctx context.Context, id string) (*models.Account, error) {
	var a models.Account
	err := r.db.QueryRow(ctx, `
		SELECT id, name, type, balance, currency, created_at, updated_at
		FROM accounts
		WHERE id = $1
	`, id).Scan(
		&a.ID,
		&a.Name,
		&a.Type,
		&a.Balance,
		&a.Currency,
		&a.CreatedAt,
		&a.UpdatedAt,
	)

	if err == pgx.ErrNoRows {
		return nil, fmt.Errorf("account not found")
	}
	if err != nil {
		return nil, fmt.Errorf("failed to get account: %w", err)
	}

	return &a, nil
}

func (r *AccountRepository) Create(ctx context.Context, req models.CreateAccountRequest) (*models.Account, error) {
	id := uuid.New().String()
	now := time.Now()

	currency := req.Currency
	if currency == "" {
		currency = "USD"
	}

	var a models.Account
	err := r.db.QueryRow(ctx, `
		INSERT INTO accounts (id, name, type, balance, currency, created_at, updated_at)
		VALUES ($1, $2, $3, $4, $5, $6, $7)
		RETURNING id, name, type, balance, currency, created_at, updated_at
	`, id, req.Name, req.Type, req.Balance, currency, now, now).Scan(
		&a.ID,
		&a.Name,
		&a.Type,
		&a.Balance,
		&a.Currency,
		&a.CreatedAt,
		&a.UpdatedAt,
	)

	if err != nil {
		return nil, fmt.Errorf("failed to create account: %w", err)
	}

	return &a, nil
}

func (r *AccountRepository) Update(ctx context.Context, id string, req models.UpdateAccountRequest) (*models.Account, error) {
	// Get current account to preserve values not being updated
	current, err := r.GetByID(ctx, id)
	if err != nil {
		return nil, err
	}

	name := current.Name
	if req.Name != "" {
		name = req.Name
	}

	balance := current.Balance
	if req.Balance != nil {
		balance = *req.Balance
	}

	currency := current.Currency
	if req.Currency != "" {
		currency = req.Currency
	}

	var a models.Account
	err = r.db.QueryRow(ctx, `
		UPDATE accounts
		SET name = $2, balance = $3, currency = $4, updated_at = CURRENT_TIMESTAMP
		WHERE id = $1
		RETURNING id, name, type, balance, currency, created_at, updated_at
	`, id, name, balance, currency).Scan(
		&a.ID,
		&a.Name,
		&a.Type,
		&a.Balance,
		&a.Currency,
		&a.CreatedAt,
		&a.UpdatedAt,
	)

	if err == pgx.ErrNoRows {
		return nil, fmt.Errorf("account not found")
	}
	if err != nil {
		return nil, fmt.Errorf("failed to update account: %w", err)
	}

	return &a, nil
}

func (r *AccountRepository) Delete(ctx context.Context, id string) error {
	result, err := r.db.Exec(ctx, "DELETE FROM accounts WHERE id = $1", id)

	if err != nil {
		return fmt.Errorf("failed to delete account: %w", err)
	}

	if result.RowsAffected() == 0 {
		return fmt.Errorf("account not found")
	}

	return nil
}

func (r *AccountRepository) UpdateBalance(ctx context.Context, id string, amount float64) error {
	result, err := r.db.Exec(ctx, `
		UPDATE accounts
		SET balance = balance + $1, updated_at = CURRENT_TIMESTAMP
		WHERE id = $2
	`, amount, id)

	if err != nil {
		return fmt.Errorf("failed to update account balance: %w", err)
	}

	if result.RowsAffected() == 0 {
		return fmt.Errorf("account not found")
	}

	return nil
}

func (r *AccountRepository) GetByType(ctx context.Context, accountType models.AccountType) ([]models.Account, error) {
	rows, err := r.db.Query(ctx, `
		SELECT id, name, type, balance, currency, created_at, updated_at
		FROM accounts
		WHERE type = $1
		ORDER BY created_at DESC
	`, accountType)
	if err != nil {
		return nil, fmt.Errorf("failed to query accounts by type: %w", err)
	}
	defer rows.Close()

	var accounts []models.Account
	for rows.Next() {
		var a models.Account
		err := rows.Scan(
			&a.ID,
			&a.Name,
			&a.Type,
			&a.Balance,
			&a.Currency,
			&a.CreatedAt,
			&a.UpdatedAt,
		)
		if err != nil {
			return nil, fmt.Errorf("failed to scan account: %w", err)
		}
		accounts = append(accounts, a)
	}

	return accounts, rows.Err()
}
