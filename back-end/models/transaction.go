package models

import "time"

type TransactionType string

const (
	TransactionTypeIncome   TransactionType = "income"
	TransactionTypeSpending TransactionType = "spending"
)

type Transaction struct {
	ID          string          `json:"id" db:"id"`
	Type        TransactionType `json:"type" db:"type"`
	Amount      float64         `json:"amount" db:"amount"`
	Description string          `json:"description" db:"description"`
	Date        time.Time       `json:"date" db:"date"`
	Category    *string         `json:"category,omitempty" db:"category"`
	Tags        []string        `json:"tags,omitempty" db:"tags"`
	AccountID   *string         `json:"account_id,omitempty" db:"account_id"`
	Currency    *string         `json:"currency,omitempty" db:"currency"`
	CreatedAt   time.Time       `json:"created_at" db:"created_at"`
	UpdatedAt   time.Time       `json:"updated_at" db:"updated_at"`
}

type CreateTransactionRequest struct {
	Type        string   `json:"type" binding:"required,oneof=income spending"`
	Amount      float64  `json:"amount" binding:"required,gt=0"`
	Description string   `json:"description"`
	Date        string   `json:"date" binding:"required"`
	Category    *string  `json:"category,omitempty"`
	Tags        []string `json:"tags,omitempty"`
	AccountID   *string  `json:"account_id,omitempty"`
}

type UpdateTransactionRequest struct {
	Type        string   `json:"type" binding:"required,oneof=income spending"`
	Amount      float64  `json:"amount" binding:"required,gt=0"`
	Description string   `json:"description"`
	Date        string   `json:"date" binding:"required"`
	Category    *string  `json:"category,omitempty"`
	Tags        []string `json:"tags,omitempty"`
	AccountID   *string  `json:"account_id,omitempty"`
}

type TransactionSummary struct {
	Currency      string  `json:"currency"`
	TotalIncome   float64 `json:"totalIncome"`
	TotalSpending float64 `json:"totalSpending"`
	Balance       float64 `json:"balance"`
}
