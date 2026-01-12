package repository

import (
	"context"
	"daily-spending-api/models"
	"fmt"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

type UserSettingsRepository struct {
	db *pgxpool.Pool
}

func NewUserSettingsRepository(db *pgxpool.Pool) *UserSettingsRepository {
	return &UserSettingsRepository{db: db}
}

func (r *UserSettingsRepository) Get(ctx context.Context) (*models.UserSettings, error) {
	var settings models.UserSettings
	err := r.db.QueryRow(ctx, `
		SELECT id, main_currency, created_at, updated_at
		FROM user_settings
		WHERE id = 'default'
	`).Scan(&settings.ID, &settings.MainCurrency, &settings.CreatedAt, &settings.UpdatedAt)

	if err == pgx.ErrNoRows {
		// Create default settings if none exist
		return r.CreateDefault(ctx)
	}
	if err != nil {
		return nil, fmt.Errorf("failed to get user settings: %w", err)
	}

	return &settings, nil
}

func (r *UserSettingsRepository) CreateDefault(ctx context.Context) (*models.UserSettings, error) {
	now := time.Now()
	var settings models.UserSettings
	err := r.db.QueryRow(ctx, `
		INSERT INTO user_settings (id, main_currency, created_at, updated_at)
		VALUES ('default', 'USD', $1, $2)
		RETURNING id, main_currency, created_at, updated_at
	`, now, now).Scan(&settings.ID, &settings.MainCurrency, &settings.CreatedAt, &settings.UpdatedAt)

	if err != nil {
		return nil, fmt.Errorf("failed to create default settings: %w", err)
	}

	return &settings, nil
}

func (r *UserSettingsRepository) Update(ctx context.Context, req models.UpdateUserSettingsRequest) (*models.UserSettings, error) {
	var settings models.UserSettings
	err := r.db.QueryRow(ctx, `
		UPDATE user_settings
		SET main_currency = $1, updated_at = CURRENT_TIMESTAMP
		WHERE id = 'default'
		RETURNING id, main_currency, created_at, updated_at
	`, req.MainCurrency).Scan(&settings.ID, &settings.MainCurrency, &settings.CreatedAt, &settings.UpdatedAt)

	if err == pgx.ErrNoRows {
		return r.CreateDefault(ctx)
	}
	if err != nil {
		return nil, fmt.Errorf("failed to update user settings: %w", err)
	}

	return &settings, nil
}
