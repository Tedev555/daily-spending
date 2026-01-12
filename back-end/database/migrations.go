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

	// Run accounts migration
	accountsSQL := `
	-- Accounts table
	CREATE TABLE IF NOT EXISTS accounts (
		id TEXT PRIMARY KEY,
		name VARCHAR(255) NOT NULL,
		type VARCHAR(50) NOT NULL CHECK (type IN ('checking', 'savings', 'investment', 'credit', 'loan', 'cash')),
		balance DECIMAL(15, 2) DEFAULT 0,
		currency VARCHAR(3) DEFAULT 'USD',
		created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
		updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
	);

	CREATE INDEX IF NOT EXISTS idx_accounts_type ON accounts(type);

	-- Add account_id to transactions (nullable for backward compatibility)
	ALTER TABLE transactions ADD COLUMN IF NOT EXISTS account_id TEXT REFERENCES accounts(id) ON DELETE SET NULL;

	CREATE INDEX IF NOT EXISTS idx_transactions_account_id ON transactions(account_id);
	`

	_, err = DB.Exec(ctx, accountsSQL)
	if err != nil {
		return fmt.Errorf("failed to create accounts table: %w", err)
	}

	// Run investments migration
	investmentsSQL := `
	-- Investment holdings table (current portfolio state)
	CREATE TABLE IF NOT EXISTS investment_holdings (
		id TEXT PRIMARY KEY,
		account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
		symbol VARCHAR(20),
		name VARCHAR(255),
		quantity DECIMAL(15, 4) NOT NULL DEFAULT 0,
		average_cost_basis DECIMAL(15, 2) NOT NULL DEFAULT 0,
		current_price DECIMAL(15, 2),
		last_updated TIMESTAMP,
		created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
		updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
	);

	CREATE INDEX IF NOT EXISTS idx_investment_holdings_account_id ON investment_holdings(account_id);
	CREATE INDEX IF NOT EXISTS idx_investment_holdings_symbol ON investment_holdings(symbol);

	-- Investment transactions table (detailed transaction history)
	CREATE TABLE IF NOT EXISTS investment_transactions (
		id TEXT PRIMARY KEY,
		account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
		transaction_id TEXT REFERENCES transactions(id) ON DELETE SET NULL,
		type VARCHAR(50) NOT NULL CHECK (type IN ('buy', 'sell', 'dividend', 'interest', 'fee', 'transfer_in', 'transfer_out')),
		symbol VARCHAR(20),
		quantity DECIMAL(15, 4),
		price_per_share DECIMAL(15, 2),
		total_amount DECIMAL(15, 2) NOT NULL,
		fees DECIMAL(15, 2) DEFAULT 0,
		realized_gain_loss DECIMAL(15, 2),
		date DATE NOT NULL,
		notes TEXT,
		created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
	);

	CREATE INDEX IF NOT EXISTS idx_investment_transactions_account_id ON investment_transactions(account_id);
	CREATE INDEX IF NOT EXISTS idx_investment_transactions_date ON investment_transactions(date DESC);
	CREATE INDEX IF NOT EXISTS idx_investment_transactions_symbol ON investment_transactions(symbol);
	CREATE INDEX IF NOT EXISTS idx_investment_transactions_type ON investment_transactions(type);
	`

	_, err = DB.Exec(ctx, investmentsSQL)
	if err != nil {
		return fmt.Errorf("failed to create investment tables: %w", err)
	}

	// Run currency settings migration
	currencySQL := `
	-- User settings table (for main currency preference)
	CREATE TABLE IF NOT EXISTS user_settings (
		id TEXT PRIMARY KEY DEFAULT 'default',
		main_currency VARCHAR(3) DEFAULT 'USD',
		created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
		updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
	);

	-- Exchange rates table
	CREATE TABLE IF NOT EXISTS exchange_rates (
		id TEXT PRIMARY KEY,
		base_currency VARCHAR(3) NOT NULL,
		target_currency VARCHAR(3) NOT NULL,
		rate DECIMAL(15, 6) NOT NULL,
		date DATE NOT NULL,
		source VARCHAR(50) DEFAULT 'manual',
		created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
		updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
		UNIQUE(base_currency, target_currency, date)
	);

	CREATE INDEX IF NOT EXISTS idx_exchange_rates_base_target ON exchange_rates(base_currency, target_currency);
	CREATE INDEX IF NOT EXISTS idx_exchange_rates_date ON exchange_rates(date DESC);
	`

	_, err = DB.Exec(ctx, currencySQL)
	if err != nil {
		return fmt.Errorf("failed to create currency tables: %w", err)
	}

	return nil
}
