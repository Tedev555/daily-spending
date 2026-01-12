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

type InvestmentRepository struct {
	db              *pgxpool.Pool
	accountRepo     *AccountRepository
	transactionRepo *TransactionRepository
}

func NewInvestmentRepository(db *pgxpool.Pool, accountRepo *AccountRepository, transactionRepo *TransactionRepository) *InvestmentRepository {
	return &InvestmentRepository{
		db:              db,
		accountRepo:     accountRepo,
		transactionRepo: transactionRepo,
	}
}

func (r *InvestmentRepository) CreateInvestmentTransaction(ctx context.Context, req models.CreateInvestmentTransactionRequest) (*models.InvestmentTransaction, error) {
	date, err := time.Parse("2006-01-02", req.Date)
	if err != nil {
		return nil, fmt.Errorf("invalid date format: %w", err)
	}

	id := uuid.New().String()
	now := time.Now()

	invType := models.InvestmentTransactionType(req.Type)

	var realizedGainLoss *float64
	if req.RealizedGainLoss != nil {
		realizedGainLoss = req.RealizedGainLoss
	}

	// For buy transactions, create a spending transaction first
	// For sell transactions, create an income transaction first
	// For dividend/interest, create an income transaction
	// For fee, create a spending transaction
	var transactionID *string
	if req.Type == "buy" {
		// Create spending transaction
		description := "Investment purchase"
		if req.Symbol != nil {
			description = fmt.Sprintf("Investment purchase: %s", *req.Symbol)
		}
		if req.Notes != nil && *req.Notes != "" {
			description = fmt.Sprintf("%s - %s", description, *req.Notes)
		}

		investmentCategory := "Investment"
		spendingTx := models.CreateTransactionRequest{
			Type:        "spending",
			Amount:      req.TotalAmount + req.Fees,
			Description: description,
			Date:        req.Date,
			Category:    &investmentCategory,
			AccountID:   &req.AccountID,
		}

		createdTx, err := r.transactionRepo.Create(ctx, spendingTx)
		if err != nil {
			return nil, fmt.Errorf("failed to create spending transaction: %w", err)
		}
		transactionID = &createdTx.ID
	} else if req.Type == "sell" {
		// Create income transaction
		description := "Investment sale"
		if req.Symbol != nil {
			description = fmt.Sprintf("Investment sale: %s", *req.Symbol)
		}
		if req.Notes != nil && *req.Notes != "" {
			description = fmt.Sprintf("%s - %s", description, *req.Notes)
		}

		investmentCategory := "Investment"
		incomeTx := models.CreateTransactionRequest{
			Type:        "income",
			Amount:      req.TotalAmount - req.Fees, // Net proceeds after fees
			Description: description,
			Date:        req.Date,
			Category:    &investmentCategory,
			AccountID:   &req.AccountID,
		}

		createdTx, err := r.transactionRepo.Create(ctx, incomeTx)
		if err != nil {
			return nil, fmt.Errorf("failed to create income transaction: %w", err)
		}
		transactionID = &createdTx.ID
	} else if req.Type == "dividend" || req.Type == "interest" {
		// Create income transaction
		description := fmt.Sprintf("Investment %s", req.Type)
		if req.Symbol != nil {
			description = fmt.Sprintf("Investment %s: %s", req.Type, *req.Symbol)
		}
		if req.Notes != nil && *req.Notes != "" {
			description = fmt.Sprintf("%s - %s", description, *req.Notes)
		}

		investmentCategory := "Investment"
		incomeTx := models.CreateTransactionRequest{
			Type:        "income",
			Amount:      req.TotalAmount,
			Description: description,
			Date:        req.Date,
			Category:    &investmentCategory,
			AccountID:   &req.AccountID,
		}

		createdTx, err := r.transactionRepo.Create(ctx, incomeTx)
		if err != nil {
			return nil, fmt.Errorf("failed to create income transaction: %w", err)
		}
		transactionID = &createdTx.ID
	} else if req.Type == "fee" {
		// Create spending transaction
		description := "Investment fee"
		if req.Symbol != nil {
			description = fmt.Sprintf("Investment fee: %s", *req.Symbol)
		}
		if req.Notes != nil && *req.Notes != "" {
			description = fmt.Sprintf("%s - %s", description, *req.Notes)
		}

		investmentCategory := "Investment"
		spendingTx := models.CreateTransactionRequest{
			Type:        "spending",
			Amount:      req.TotalAmount,
			Description: description,
			Date:        req.Date,
			Category:    &investmentCategory,
			AccountID:   &req.AccountID,
		}

		createdTx, err := r.transactionRepo.Create(ctx, spendingTx)
		if err != nil {
			return nil, fmt.Errorf("failed to create spending transaction: %w", err)
		}
		transactionID = &createdTx.ID
	} else if req.TransactionID != nil {
		// Use provided transaction_id if it exists
		transactionID = req.TransactionID
	}

	var inv models.InvestmentTransaction
	err = r.db.QueryRow(ctx, `
		INSERT INTO investment_transactions (id, account_id, transaction_id, type, symbol, quantity, price_per_share, total_amount, fees, realized_gain_loss, date, notes, created_at)
		VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
		RETURNING id, account_id, transaction_id, type, symbol, quantity, price_per_share, total_amount, fees, realized_gain_loss, date, notes, created_at
	`, id, req.AccountID, transactionID, invType, req.Symbol, req.Quantity, req.PricePerShare, req.TotalAmount, req.Fees, realizedGainLoss, date, req.Notes, now).Scan(
		&inv.ID,
		&inv.AccountID,
		&inv.TransactionID,
		&inv.Type,
		&inv.Symbol,
		&inv.Quantity,
		&inv.PricePerShare,
		&inv.TotalAmount,
		&inv.Fees,
		&inv.RealizedGainLoss,
		&inv.Date,
		&inv.Notes,
		&inv.CreatedAt,
	)

	if err != nil {
		return nil, fmt.Errorf("failed to create investment transaction: %w", err)
	}

	// Update holdings for buy/sell transactions
	if req.Type == "buy" && req.Symbol != nil && req.Quantity != nil && req.PricePerShare != nil {
		err = r.updateHoldingOnBuy(ctx, req.AccountID, *req.Symbol, *req.Quantity, *req.PricePerShare)
		if err != nil {
			return nil, fmt.Errorf("failed to update holding: %w", err)
		}
		// Account balance is updated via the spending transaction created above
	} else if req.Type == "sell" && req.Symbol != nil && req.Quantity != nil && req.PricePerShare != nil {
		err = r.updateHoldingOnSell(ctx, req.AccountID, *req.Symbol, *req.Quantity, *req.PricePerShare)
		if err != nil {
			return nil, fmt.Errorf("failed to update holding: %w", err)
		}
		// Account balance is updated via the income transaction created above
	} else if req.Type == "dividend" || req.Type == "interest" {
		// Account balance is updated via the income transaction created above
	} else if req.Type == "fee" {
		// Account balance is updated via the spending transaction created above
	}

	return &inv, nil
}

func (r *InvestmentRepository) updateHoldingOnBuy(ctx context.Context, accountID, symbol string, quantity, pricePerShare float64) error {
	// Get existing holding
	var holding models.InvestmentHolding
	err := r.db.QueryRow(ctx, `
		SELECT id, account_id, symbol, name, quantity, average_cost_basis, current_price, last_updated, created_at, updated_at
		FROM investment_holdings
		WHERE account_id = $1 AND symbol = $2
	`, accountID, symbol).Scan(
		&holding.ID,
		&holding.AccountID,
		&holding.Symbol,
		&holding.Name,
		&holding.Quantity,
		&holding.AverageCostBasis,
		&holding.CurrentPrice,
		&holding.LastUpdated,
		&holding.CreatedAt,
		&holding.UpdatedAt,
	)

	if err == pgx.ErrNoRows {
		// Create new holding
		id := uuid.New().String()
		now := time.Now()
		_, err = r.db.Exec(ctx, `
			INSERT INTO investment_holdings (id, account_id, symbol, quantity, average_cost_basis, created_at, updated_at)
			VALUES ($1, $2, $3, $4, $5, $6, $7)
		`, id, accountID, symbol, quantity, pricePerShare, now, now)
		return err
	}
	if err != nil {
		return fmt.Errorf("failed to get holding: %w", err)
	}

	// Update existing holding with weighted average cost basis
	newQuantity := holding.Quantity + quantity
	newAvgCost := ((holding.Quantity * holding.AverageCostBasis) + (quantity * pricePerShare)) / newQuantity

	_, err = r.db.Exec(ctx, `
		UPDATE investment_holdings
		SET quantity = $1, average_cost_basis = $2, updated_at = CURRENT_TIMESTAMP
		WHERE id = $3
	`, newQuantity, newAvgCost, holding.ID)
	return err
}

func (r *InvestmentRepository) updateHoldingOnSell(ctx context.Context, accountID, symbol string, quantity, pricePerShare float64) error {
	// Get existing holding
	var holding models.InvestmentHolding
	err := r.db.QueryRow(ctx, `
		SELECT id, account_id, symbol, name, quantity, average_cost_basis, current_price, last_updated, created_at, updated_at
		FROM investment_holdings
		WHERE account_id = $1 AND symbol = $2
	`, accountID, symbol).Scan(
		&holding.ID,
		&holding.AccountID,
		&holding.Symbol,
		&holding.Name,
		&holding.Quantity,
		&holding.AverageCostBasis,
		&holding.CurrentPrice,
		&holding.LastUpdated,
		&holding.CreatedAt,
		&holding.UpdatedAt,
	)

	if err == pgx.ErrNoRows {
		return fmt.Errorf("holding not found for symbol %s", symbol)
	}
	if err != nil {
		return fmt.Errorf("failed to get holding: %w", err)
	}

	if holding.Quantity < quantity {
		return fmt.Errorf("insufficient quantity: have %f, trying to sell %f", holding.Quantity, quantity)
	}

	newQuantity := holding.Quantity - quantity

	if newQuantity == 0 {
		// Delete holding if quantity reaches zero
		_, err = r.db.Exec(ctx, `DELETE FROM investment_holdings WHERE id = $1`, holding.ID)
	} else {
		// Update quantity, keep average cost basis
		_, err = r.db.Exec(ctx, `
			UPDATE investment_holdings
			SET quantity = $1, updated_at = CURRENT_TIMESTAMP
			WHERE id = $2
		`, newQuantity, holding.ID)
	}
	return err
}

func (r *InvestmentRepository) GetInvestmentTransactions(ctx context.Context, accountID *string) ([]models.InvestmentTransaction, error) {
	var rows pgx.Rows
	var err error

	if accountID != nil {
		rows, err = r.db.Query(ctx, `
			SELECT id, account_id, transaction_id, type, symbol, quantity, price_per_share, total_amount, fees, realized_gain_loss, date, notes, created_at
			FROM investment_transactions
			WHERE account_id = $1
			ORDER BY date DESC, created_at DESC
		`, *accountID)
	} else {
		rows, err = r.db.Query(ctx, `
			SELECT id, account_id, transaction_id, type, symbol, quantity, price_per_share, total_amount, fees, realized_gain_loss, date, notes, created_at
			FROM investment_transactions
			ORDER BY date DESC, created_at DESC
		`)
	}

	if err != nil {
		return nil, fmt.Errorf("failed to query investment transactions: %w", err)
	}
	defer rows.Close()

	var transactions []models.InvestmentTransaction
	for rows.Next() {
		var inv models.InvestmentTransaction
		err := rows.Scan(
			&inv.ID,
			&inv.AccountID,
			&inv.TransactionID,
			&inv.Type,
			&inv.Symbol,
			&inv.Quantity,
			&inv.PricePerShare,
			&inv.TotalAmount,
			&inv.Fees,
			&inv.RealizedGainLoss,
			&inv.Date,
			&inv.Notes,
			&inv.CreatedAt,
		)
		if err != nil {
			return nil, fmt.Errorf("failed to scan investment transaction: %w", err)
		}
		transactions = append(transactions, inv)
	}

	return transactions, rows.Err()
}

func (r *InvestmentRepository) GetHoldings(ctx context.Context, accountID *string) ([]models.InvestmentHolding, error) {
	var rows pgx.Rows
	var err error

	if accountID != nil {
		rows, err = r.db.Query(ctx, `
			SELECT id, account_id, symbol, name, quantity, average_cost_basis, current_price, last_updated, created_at, updated_at
			FROM investment_holdings
			WHERE account_id = $1
			ORDER BY symbol
		`, *accountID)
	} else {
		rows, err = r.db.Query(ctx, `
			SELECT id, account_id, symbol, name, quantity, average_cost_basis, current_price, last_updated, created_at, updated_at
			FROM investment_holdings
			ORDER BY account_id, symbol
		`)
	}

	if err != nil {
		return nil, fmt.Errorf("failed to query holdings: %w", err)
	}
	defer rows.Close()

	var holdings []models.InvestmentHolding
	for rows.Next() {
		var h models.InvestmentHolding
		err := rows.Scan(
			&h.ID,
			&h.AccountID,
			&h.Symbol,
			&h.Name,
			&h.Quantity,
			&h.AverageCostBasis,
			&h.CurrentPrice,
			&h.LastUpdated,
			&h.CreatedAt,
			&h.UpdatedAt,
		)
		if err != nil {
			return nil, fmt.Errorf("failed to scan holding: %w", err)
		}
		holdings = append(holdings, h)
	}

	return holdings, rows.Err()
}

func (r *InvestmentRepository) UpdateHolding(ctx context.Context, id string, currentPrice *float64, name *string) (*models.InvestmentHolding, error) {
	// Get current holding
	var current models.InvestmentHolding
	err := r.db.QueryRow(ctx, `
		SELECT id, account_id, symbol, name, quantity, average_cost_basis, current_price, last_updated, created_at, updated_at
		FROM investment_holdings
		WHERE id = $1
	`, id).Scan(
		&current.ID,
		&current.AccountID,
		&current.Symbol,
		&current.Name,
		&current.Quantity,
		&current.AverageCostBasis,
		&current.CurrentPrice,
		&current.LastUpdated,
		&current.CreatedAt,
		&current.UpdatedAt,
	)

	if err == pgx.ErrNoRows {
		return nil, fmt.Errorf("holding not found")
	}
	if err != nil {
		return nil, fmt.Errorf("failed to get holding: %w", err)
	}

	// Update values
	updatePrice := current.CurrentPrice
	updateLastUpdated := current.LastUpdated
	updateName := current.Name

	if currentPrice != nil {
		now := time.Now()
		updatePrice = currentPrice
		updateLastUpdated = &now
	}

	if name != nil {
		updateName = name
	}

	var h models.InvestmentHolding
	err = r.db.QueryRow(ctx, `
		UPDATE investment_holdings
		SET current_price = $1, last_updated = $2, name = $3, updated_at = CURRENT_TIMESTAMP
		WHERE id = $4
		RETURNING id, account_id, symbol, name, quantity, average_cost_basis, current_price, last_updated, created_at, updated_at
	`, updatePrice, updateLastUpdated, updateName, id).Scan(
		&h.ID,
		&h.AccountID,
		&h.Symbol,
		&h.Name,
		&h.Quantity,
		&h.AverageCostBasis,
		&h.CurrentPrice,
		&h.LastUpdated,
		&h.CreatedAt,
		&h.UpdatedAt,
	)

	if err != nil {
		return nil, fmt.Errorf("failed to update holding: %w", err)
	}

	return &h, nil
}

func (r *InvestmentRepository) GetInvestmentSummary(ctx context.Context, accountID string) (*models.InvestmentSummary, error) {
	var summary models.InvestmentSummary

	// Calculate total invested (sum of buy transactions)
	err := r.db.QueryRow(ctx, `
		SELECT COALESCE(SUM(total_amount + fees), 0)
		FROM investment_transactions
		WHERE account_id = $1 AND type = 'buy'
	`, accountID).Scan(&summary.TotalInvested)
	if err != nil {
		return nil, fmt.Errorf("failed to calculate total invested: %w", err)
	}

	// Calculate dividends received
	err = r.db.QueryRow(ctx, `
		SELECT COALESCE(SUM(total_amount), 0)
		FROM investment_transactions
		WHERE account_id = $1 AND type IN ('dividend', 'interest')
	`, accountID).Scan(&summary.DividendsReceived)
	if err != nil {
		return nil, fmt.Errorf("failed to calculate dividends: %w", err)
	}

	// Calculate capital gains and losses
	err = r.db.QueryRow(ctx, `
		SELECT 
			COALESCE(SUM(CASE WHEN realized_gain_loss > 0 THEN realized_gain_loss ELSE 0 END), 0) as gains,
			COALESCE(SUM(CASE WHEN realized_gain_loss < 0 THEN ABS(realized_gain_loss) ELSE 0 END), 0) as losses
		FROM investment_transactions
		WHERE account_id = $1 AND type = 'sell' AND realized_gain_loss IS NOT NULL
	`, accountID).Scan(&summary.CapitalGains, &summary.CapitalLosses)
	if err != nil {
		return nil, fmt.Errorf("failed to calculate gains/losses: %w", err)
	}

	// Calculate fees paid
	err = r.db.QueryRow(ctx, `
		SELECT COALESCE(SUM(fees), 0)
		FROM investment_transactions
		WHERE account_id = $1
	`, accountID).Scan(&summary.FeesPaid)
	if err != nil {
		return nil, fmt.Errorf("failed to calculate fees: %w", err)
	}

	// Calculate current portfolio value
	err = r.db.QueryRow(ctx, `
		SELECT COALESCE(SUM(
			CASE 
				WHEN current_price IS NOT NULL THEN quantity * current_price
				ELSE quantity * average_cost_basis
			END
		), 0)
		FROM investment_holdings
		WHERE account_id = $1
	`, accountID).Scan(&summary.CurrentValue)
	if err != nil {
		return nil, fmt.Errorf("failed to calculate current value: %w", err)
	}

	// Calculate total return
	summary.TotalReturn = summary.CurrentValue - summary.TotalInvested + summary.DividendsReceived + summary.CapitalGains - summary.CapitalLosses

	// Calculate return percentage
	if summary.TotalInvested > 0 {
		summary.TotalReturnPercent = (summary.TotalReturn / summary.TotalInvested) * 100
	}

	return &summary, nil
}

func (r *InvestmentRepository) GetPortfolioValue(ctx context.Context, accountID string) (float64, error) {
	var value float64
	err := r.db.QueryRow(ctx, `
		SELECT COALESCE(SUM(
			CASE 
				WHEN current_price IS NOT NULL THEN quantity * current_price
				ELSE quantity * average_cost_basis
			END
		), 0)
		FROM investment_holdings
		WHERE account_id = $1
	`, accountID).Scan(&value)
	if err != nil {
		return 0, fmt.Errorf("failed to calculate portfolio value: %w", err)
	}
	return value, nil
}
