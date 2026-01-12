package models

import "time"

type UserSettings struct {
	ID           string    `json:"id" db:"id"`
	MainCurrency string    `json:"main_currency" db:"main_currency"`
	CreatedAt    time.Time `json:"created_at" db:"created_at"`
	UpdatedAt    time.Time `json:"updated_at" db:"updated_at"`
}

type UpdateUserSettingsRequest struct {
	MainCurrency string `json:"main_currency" binding:"required,len=3"`
}
