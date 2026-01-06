package database

import (
	"context"
	"fmt"
)

func RunMigrations() error {
	ctx := context.Background()

	// Enable UUID extension
	_, err := DB.Exec(ctx, `CREATE EXTENSION IF NOT EXISTS "uuid-ossp"`)
	if err != nil {
		return fmt.Errorf("failed to enable UUID extension: %w", err)
	}

	// Create transactions table
	createTableSQL := `
	CREATE TABLE IF NOT EXISTS transactions (
		id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
		type VARCHAR(20) NOT NULL CHECK (type IN ('income', 'spending')),
		amount DECIMAL(15, 2) NOT NULL CHECK (amount > 0),
		description TEXT,
		date DATE NOT NULL,
		category VARCHAR(100),
		tags TEXT[],
		created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
		updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
	);

	CREATE INDEX IF NOT EXISTS idx_transactions_date ON transactions(date DESC);
	CREATE INDEX IF NOT EXISTS idx_transactions_type ON transactions(type);
	`

	_, err = DB.Exec(ctx, createTableSQL)
	if err != nil {
		return fmt.Errorf("failed to create transactions table: %w", err)
	}

	// Create function to update updated_at timestamp
	updateTriggerSQL := `
	CREATE OR REPLACE FUNCTION update_updated_at_column()
	RETURNS TRIGGER AS $$
	BEGIN
		NEW.updated_at = CURRENT_TIMESTAMP;
		RETURN NEW;
	END;
	$$ language 'plpgsql';

	DROP TRIGGER IF EXISTS update_transactions_updated_at ON transactions;
	CREATE TRIGGER update_transactions_updated_at
		BEFORE UPDATE ON transactions
		FOR EACH ROW
		EXECUTE FUNCTION update_updated_at_column();
	`

	_, err = DB.Exec(ctx, updateTriggerSQL)
	if err != nil {
		return fmt.Errorf("failed to create update trigger: %w", err)
	}

	return nil
}

