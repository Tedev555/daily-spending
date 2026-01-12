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
