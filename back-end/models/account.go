package models

import "time"

type AccountType string

const (
	AccountTypeChecking   AccountType = "checking"
	AccountTypeSavings    AccountType = "savings"
	AccountTypeInvestment AccountType = "investment"
	AccountTypeCredit     AccountType = "credit"
	AccountTypeLoan       AccountType = "loan"
	AccountTypeCash       AccountType = "cash"
)

type Account struct {
	ID        string      `json:"id" db:"id"`
	Name      string      `json:"name" db:"name"`
	Type      AccountType `json:"type" db:"type"`
	Balance   float64     `json:"balance" db:"balance"`
	Currency  string      `json:"currency" db:"currency"`
	CreatedAt time.Time   `json:"created_at" db:"created_at"`
	UpdatedAt time.Time   `json:"updated_at" db:"updated_at"`
}

type CreateAccountRequest struct {
	Name     string  `json:"name" binding:"required"`
	Type     string  `json:"type" binding:"required,oneof=checking savings investment credit loan cash"`
	Balance  float64 `json:"balance"`
	Currency string  `json:"currency"`
}

type UpdateAccountRequest struct {
	Name     string   `json:"name"`
	Balance  *float64 `json:"balance"`
	Currency string   `json:"currency"`
}
