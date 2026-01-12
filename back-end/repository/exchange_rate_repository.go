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

type ExchangeRateRepository struct {
	db *pgxpool.Pool
}

func NewExchangeRateRepository(db *pgxpool.Pool) *ExchangeRateRepository {
	return &ExchangeRateRepository{db: db}
}

func (r *ExchangeRateRepository) GetRate(ctx context.Context, baseCurrency, targetCurrency string, date time.Time) (float64, error) {
	// If same currency, return 1.0
	if baseCurrency == targetCurrency {
		return 1.0, nil
	}

	var rate float64
	err := r.db.QueryRow(ctx, `
		SELECT rate
		FROM exchange_rates
		WHERE base_currency = $1 AND target_currency = $2 AND date <= $3
		ORDER BY date DESC
		LIMIT 1
	`, baseCurrency, targetCurrency, date).Scan(&rate)

	if err == pgx.ErrNoRows {
		// Try reverse rate
		err = r.db.QueryRow(ctx, `
			SELECT 1.0 / rate
			FROM exchange_rates
			WHERE base_currency = $1 AND target_currency = $2 AND date <= $3
			ORDER BY date DESC
			LIMIT 1
		`, targetCurrency, baseCurrency, date).Scan(&rate)
		if err == pgx.ErrNoRows {
			return 0, fmt.Errorf("exchange rate not found for %s to %s", baseCurrency, targetCurrency)
		}
		if err != nil {
			return 0, fmt.Errorf("failed to get reverse exchange rate: %w", err)
		}
		return rate, nil
	}
	if err != nil {
		return 0, fmt.Errorf("failed to get exchange rate: %w", err)
	}

	return rate, nil
}

func (r *ExchangeRateRepository) Create(ctx context.Context, req models.CreateExchangeRateRequest) (*models.ExchangeRate, error) {
	id := uuid.New().String()
	date, err := time.Parse("2006-01-02", req.Date)
	if err != nil {
		return nil, fmt.Errorf("invalid date format: %w", err)
	}

	now := time.Now()
	var rate models.ExchangeRate
	err = r.db.QueryRow(ctx, `
		INSERT INTO exchange_rates (id, base_currency, target_currency, rate, date, source, created_at, updated_at)
		VALUES ($1, $2, $3, $4, $5, 'manual', $6, $7)
		ON CONFLICT (base_currency, target_currency, date) 
		DO UPDATE SET rate = EXCLUDED.rate, updated_at = EXCLUDED.updated_at
		RETURNING id, base_currency, target_currency, rate, date, source, created_at, updated_at
	`, id, req.BaseCurrency, req.TargetCurrency, req.Rate, date, now, now).Scan(
		&rate.ID, &rate.BaseCurrency, &rate.TargetCurrency, &rate.Rate, &rate.Date, &rate.Source, &rate.CreatedAt, &rate.UpdatedAt,
	)

	if err != nil {
		return nil, fmt.Errorf("failed to create exchange rate: %w", err)
	}

	return &rate, nil
}

func (r *ExchangeRateRepository) GetAll(ctx context.Context) ([]models.ExchangeRate, error) {
	rows, err := r.db.Query(ctx, `
		SELECT id, base_currency, target_currency, rate, date, source, created_at, updated_at
		FROM exchange_rates
		ORDER BY date DESC, base_currency, target_currency
	`)
	if err != nil {
		return nil, fmt.Errorf("failed to get exchange rates: %w", err)
	}
	defer rows.Close()

	var rates []models.ExchangeRate
	for rows.Next() {
		var rate models.ExchangeRate
		if err := rows.Scan(&rate.ID, &rate.BaseCurrency, &rate.TargetCurrency, &rate.Rate, &rate.Date, &rate.Source, &rate.CreatedAt, &rate.UpdatedAt); err != nil {
			return nil, fmt.Errorf("failed to scan exchange rate: %w", err)
		}
		rates = append(rates, rate)
	}

	return rates, nil
}

func (r *ExchangeRateRepository) Delete(ctx context.Context, id string) error {
	result, err := r.db.Exec(ctx, `
		DELETE FROM exchange_rates
		WHERE id = $1
	`, id)

	if err != nil {
		return fmt.Errorf("failed to delete exchange rate: %w", err)
	}

	if result.RowsAffected() == 0 {
		return fmt.Errorf("exchange rate not found")
	}

	return nil
}
