package handlers

import (
	"daily-spending-api/models"
	"daily-spending-api/repository"
	"net/http"

	"github.com/gin-gonic/gin"
)

type InvestmentHandler struct {
	invRepo    *repository.InvestmentRepository
	accountRepo *repository.AccountRepository
}

func NewInvestmentHandler(invRepo *repository.InvestmentRepository, accountRepo *repository.AccountRepository) *InvestmentHandler {
	return &InvestmentHandler{
		invRepo:    invRepo,
		accountRepo: accountRepo,
	}
}

// CreateInvestmentTransaction handles POST /api/investments/transactions
func (h *InvestmentHandler) CreateInvestmentTransaction(c *gin.Context) {
	var req models.CreateInvestmentTransactionRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// For sell transactions, calculate realized gain/loss
	if req.Type == "sell" && req.Symbol != nil && req.Quantity != nil && req.PricePerShare != nil {
		holdings, err := h.invRepo.GetHoldings(c.Request.Context(), &req.AccountID)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
			return
		}

		// Find the holding for this symbol
		var holding *models.InvestmentHolding
		for i := range holdings {
			if holdings[i].Symbol != nil && *holdings[i].Symbol == *req.Symbol {
				holding = &holdings[i]
				break
			}
		}

		if holding == nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": "holding not found for symbol"})
			return
		}

		// Calculate realized gain/loss
		realizedGainLoss := (*req.PricePerShare - holding.AverageCostBasis) * *req.Quantity
		req.RealizedGainLoss = &realizedGainLoss
	}

	transaction, err := h.invRepo.CreateInvestmentTransaction(c.Request.Context(), req)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusCreated, transaction)
}

// GetInvestmentTransactions handles GET /api/investments/transactions
func (h *InvestmentHandler) GetInvestmentTransactions(c *gin.Context) {
	accountID := c.Query("account_id")
	var accountIDPtr *string
	if accountID != "" {
		accountIDPtr = &accountID
	}

	transactions, err := h.invRepo.GetInvestmentTransactions(c.Request.Context(), accountIDPtr)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, transactions)
}

// GetInvestmentTransaction handles GET /api/investments/transactions/:id
func (h *InvestmentHandler) GetInvestmentTransaction(c *gin.Context) {
	// This would require adding GetByID to investment repository
	// For now, return not implemented
	c.JSON(http.StatusNotImplemented, gin.H{"error": "not implemented"})
}

// UpdateInvestmentTransaction handles PUT /api/investments/transactions/:id
func (h *InvestmentHandler) UpdateInvestmentTransaction(c *gin.Context) {
	// This would require adding Update to investment repository
	// For now, return not implemented
	c.JSON(http.StatusNotImplemented, gin.H{"error": "not implemented"})
}

// DeleteInvestmentTransaction handles DELETE /api/investments/transactions/:id
func (h *InvestmentHandler) DeleteInvestmentTransaction(c *gin.Context) {
	// This would require adding Delete to investment repository
	// For now, return not implemented
	c.JSON(http.StatusNotImplemented, gin.H{"error": "not implemented"})
}

// GetHoldings handles GET /api/investments/holdings
func (h *InvestmentHandler) GetHoldings(c *gin.Context) {
	accountID := c.Query("account_id")
	var accountIDPtr *string
	if accountID != "" {
		accountIDPtr = &accountID
	}

	holdings, err := h.invRepo.GetHoldings(c.Request.Context(), accountIDPtr)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, holdings)
}

// GetHoldingsByAccount handles GET /api/investments/holdings/:accountId
func (h *InvestmentHandler) GetHoldingsByAccount(c *gin.Context) {
	accountID := c.Param("accountId")
	holdings, err := h.invRepo.GetHoldings(c.Request.Context(), &accountID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, holdings)
}

// UpdateHolding handles PUT /api/investments/holdings/:id
func (h *InvestmentHandler) UpdateHolding(c *gin.Context) {
	id := c.Param("id")

	var req struct {
		CurrentPrice *float64 `json:"current_price,omitempty"`
		Name         *string  `json:"name,omitempty"`
	}

	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	holding, err := h.invRepo.UpdateHolding(c.Request.Context(), id, req.CurrentPrice, req.Name)
	if err != nil {
		if err.Error() == "holding not found" {
			c.JSON(http.StatusNotFound, gin.H{"error": err.Error()})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, holding)
}

// GetInvestmentSummary handles GET /api/investments/summary/:accountId
func (h *InvestmentHandler) GetInvestmentSummary(c *gin.Context) {
	accountID := c.Param("accountId")
	summary, err := h.invRepo.GetInvestmentSummary(c.Request.Context(), accountID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, summary)
}

// GetPortfolio handles GET /api/investments/portfolio/:accountId
func (h *InvestmentHandler) GetPortfolio(c *gin.Context) {
	accountID := c.Param("accountId")

	holdings, err := h.invRepo.GetHoldings(c.Request.Context(), &accountID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	portfolioValue, err := h.invRepo.GetPortfolioValue(c.Request.Context(), accountID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"holdings":        holdings,
		"portfolio_value": portfolioValue,
	})
}
