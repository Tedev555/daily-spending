package handlers

import (
	"daily-spending-api/repository"
	"daily-spending-api/services"
	"net/http"
	"time"

	"github.com/gin-gonic/gin"
)

type SummaryHandler struct {
	repo           *repository.TransactionRepository
	accountRepo    *repository.AccountRepository
	currencyService *services.CurrencyService
}

func NewSummaryHandler(repo *repository.TransactionRepository, accountRepo *repository.AccountRepository, currencyService *services.CurrencyService) *SummaryHandler {
	return &SummaryHandler{
		repo:            repo,
		accountRepo:     accountRepo,
		currencyService: currencyService,
	}
}

// GetSummary handles GET /api/summary
func (h *SummaryHandler) GetSummary(c *gin.Context) {
	summary, err := h.repo.GetSummary(c.Request.Context())
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	// Get main currency
	mainCurrency, err := h.currencyService.GetMainCurrency(c.Request.Context())
	if err != nil {
		mainCurrency = "USD"
	}

	// Get accounts and convert balances to main currency
	accounts, err := h.accountRepo.GetAll(c.Request.Context())
	today := time.Now()
	
	var totalAccountBalance float64
	if err == nil {
		for _, account := range accounts {
			converted, err := h.currencyService.ConvertToMain(c.Request.Context(), account.Balance, account.Currency, today)
			if err == nil {
				totalAccountBalance += converted
			}
		}
	}

	// For now, assume transactions are in USD (or we could enhance to get currency from account)
	// Convert transaction summary to main currency
	convertedIncome, _ := h.currencyService.ConvertToMain(c.Request.Context(), summary.TotalIncome, "USD", today)
	convertedSpending, _ := h.currencyService.ConvertToMain(c.Request.Context(), summary.TotalSpending, "USD", today)
	convertedBalance := convertedIncome - convertedSpending

	response := gin.H{
		"totalIncome":        convertedIncome,
		"totalSpending":      convertedSpending,
		"balance":            convertedBalance,
		"total_account_balance": totalAccountBalance,
		"currency":           mainCurrency,
	}

	c.JSON(http.StatusOK, response)
}

