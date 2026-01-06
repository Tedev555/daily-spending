package database

import (
	"context"
	"fmt"
)

func RunMigrations() error {
	ctx := context.Background()

	// Check if table exists and if ID column is UUID (old schema)
	var tableExists bool
	var idType string
	err := DB.QueryRow(ctx, `
		SELECT EXISTS (
			SELECT FROM information_schema.tables 
			WHERE table_schema = 'public' 
			AND table_name = 'transactions'
		)
	`).Scan(&tableExists)
	if err != nil {
		return fmt.Errorf("failed to check if table exists: %w", err)
	}

	if tableExists {
		// Check the current type of the id column
		err = DB.QueryRow(ctx, `
			SELECT data_type 
			FROM information_schema.columns 
			WHERE table_name = 'transactions' 
			AND column_name = 'id'
		`).Scan(&idType)
		if err != nil {
			return fmt.Errorf("failed to check id column type: %w", err)
		}

		// If ID column is UUID, migrate it to TEXT
		if idType == "uuid" {
			// First, drop the primary key constraint
			_, err = DB.Exec(ctx, `ALTER TABLE transactions DROP CONSTRAINT IF EXISTS transactions_pkey`)
			if err != nil {
				return fmt.Errorf("failed to drop primary key: %w", err)
			}

			// Alter the column type from UUID to TEXT
			_, err = DB.Exec(ctx, `ALTER TABLE transactions ALTER COLUMN id TYPE TEXT USING id::TEXT`)
			if err != nil {
				return fmt.Errorf("failed to alter id column: %w", err)
			}

			// Re-add primary key constraint
			_, err = DB.Exec(ctx, `ALTER TABLE transactions ADD PRIMARY KEY (id)`)
			if err != nil {
				return fmt.Errorf("failed to add primary key: %w", err)
			}
		}
	}

	// Create transactions table (if it doesn't exist)
	createTableSQL := `
	CREATE TABLE IF NOT EXISTS transactions (
		id TEXT PRIMARY KEY,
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

