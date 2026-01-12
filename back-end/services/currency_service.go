package services

import (
	"context"
	"daily-spending-api/repository"
	"fmt"
	"time"
)

type CurrencyService struct {
	settingsRepo *repository.UserSettingsRepository
	rateRepo     *repository.ExchangeRateRepository
}

func NewCurrencyService(settingsRepo *repository.UserSettingsRepository, rateRepo *repository.ExchangeRateRepository) *CurrencyService {
	return &CurrencyService{
		settingsRepo: settingsRepo,
		rateRepo:     rateRepo,
	}
}

func (s *CurrencyService) GetMainCurrency(ctx context.Context) (string, error) {
	settings, err := s.settingsRepo.Get(ctx)
	if err != nil {
		return "USD", err
	}
	return settings.MainCurrency, nil
}

func (s *CurrencyService) Convert(ctx context.Context, amount float64, fromCurrency, toCurrency string, date time.Time) (float64, error) {
	if fromCurrency == toCurrency {
		return amount, nil
	}

	rate, err := s.rateRepo.GetRate(ctx, fromCurrency, toCurrency, date)
	if err != nil {
		return 0, fmt.Errorf("failed to convert %s to %s: %w", fromCurrency, toCurrency, err)
	}

	return amount * rate, nil
}

func (s *CurrencyService) ConvertToMain(ctx context.Context, amount float64, fromCurrency string, date time.Time) (float64, error) {
	mainCurrency, err := s.GetMainCurrency(ctx)
	if err != nil {
		return amount, err
	}
	return s.Convert(ctx, amount, fromCurrency, mainCurrency, date)
}
