package models

import "time"

type ExchangeRate struct {
	ID            string    `json:"id" db:"id"`
	BaseCurrency  string    `json:"base_currency" db:"base_currency"`
	TargetCurrency string   `json:"target_currency" db:"target_currency"`
	Rate          float64   `json:"rate" db:"rate"`
	Date          time.Time `json:"date" db:"date"`
	Source        string    `json:"source" db:"source"`
	CreatedAt     time.Time `json:"created_at" db:"created_at"`
	UpdatedAt     time.Time `json:"updated_at" db:"updated_at"`
}

type CreateExchangeRateRequest struct {
	BaseCurrency   string  `json:"base_currency" binding:"required,len=3"`
	TargetCurrency string  `json:"target_currency" binding:"required,len=3"`
	Rate           float64 `json:"rate" binding:"required,gt=0"`
	Date           string  `json:"date" binding:"required"`
}
