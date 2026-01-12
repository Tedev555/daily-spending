package models

import "time"

type InvestmentTransactionType string

const (
	InvestmentTypeBuy         InvestmentTransactionType = "buy"
	InvestmentTypeSell        InvestmentTransactionType = "sell"
	InvestmentTypeDividend    InvestmentTransactionType = "dividend"
	InvestmentTypeInterest    InvestmentTransactionType = "interest"
	InvestmentTypeFee         InvestmentTransactionType = "fee"
	InvestmentTypeTransferIn  InvestmentTransactionType = "transfer_in"
	InvestmentTypeTransferOut InvestmentTransactionType = "transfer_out"
)

type InvestmentHolding struct {
	ID              string     `json:"id" db:"id"`
	AccountID       string     `json:"account_id" db:"account_id"`
	Symbol          *string    `json:"symbol,omitempty" db:"symbol"`
	Name            *string    `json:"name,omitempty" db:"name"`
	Quantity        float64    `json:"quantity" db:"quantity"`
	AverageCostBasis float64   `json:"average_cost_basis" db:"average_cost_basis"`
	CurrentPrice    *float64   `json:"current_price,omitempty" db:"current_price"`
	LastUpdated     *time.Time `json:"last_updated,omitempty" db:"last_updated"`
	CreatedAt       time.Time  `json:"created_at" db:"created_at"`
	UpdatedAt       time.Time  `json:"updated_at" db:"updated_at"`
}

type InvestmentTransaction struct {
	ID              string                   `json:"id" db:"id"`
	AccountID       string                   `json:"account_id" db:"account_id"`
	TransactionID   *string                  `json:"transaction_id,omitempty" db:"transaction_id"`
	Type            InvestmentTransactionType `json:"type" db:"type"`
	Symbol          *string                   `json:"symbol,omitempty" db:"symbol"`
	Quantity        *float64                 `json:"quantity,omitempty" db:"quantity"`
	PricePerShare   *float64                  `json:"price_per_share,omitempty" db:"price_per_share"`
	TotalAmount     float64                   `json:"total_amount" db:"total_amount"`
	Fees            float64                   `json:"fees" db:"fees"`
	RealizedGainLoss *float64                 `json:"realized_gain_loss,omitempty" db:"realized_gain_loss"`
	Date            time.Time                 `json:"date" db:"date"`
	Notes           *string                   `json:"notes,omitempty" db:"notes"`
	CreatedAt       time.Time                 `json:"created_at" db:"created_at"`
}

type CreateInvestmentTransactionRequest struct {
	AccountID       string   `json:"account_id" binding:"required"`
	TransactionID   *string  `json:"transaction_id,omitempty"`
	Type            string   `json:"type" binding:"required,oneof=buy sell dividend interest fee transfer_in transfer_out"`
	Symbol          *string  `json:"symbol,omitempty"`
	Quantity        *float64 `json:"quantity,omitempty"`
	PricePerShare   *float64 `json:"price_per_share,omitempty"`
	TotalAmount     float64  `json:"total_amount" binding:"required"`
	Fees            float64  `json:"fees"`
	RealizedGainLoss *float64 `json:"realized_gain_loss,omitempty"`
	Date            string   `json:"date" binding:"required"`
	Notes           *string  `json:"notes,omitempty"`
}

type InvestmentSummary struct {
	TotalInvested      float64 `json:"totalInvested"`
	CurrentValue       float64 `json:"currentValue"`
	TotalReturn        float64 `json:"totalReturn"`
	TotalReturnPercent float64 `json:"totalReturnPercent"`
	DividendsReceived  float64 `json:"dividendsReceived"`
	CapitalGains       float64 `json:"capitalGains"`
	CapitalLosses      float64 `json:"capitalLosses"`
	FeesPaid           float64 `json:"feesPaid"`
}
