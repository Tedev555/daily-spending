package handlers

import (
	"daily-spending-api/models"
	"daily-spending-api/repository"
	"net/http"

	"github.com/gin-gonic/gin"
)

type ExchangeRateHandler struct {
	repo *repository.ExchangeRateRepository
}

func NewExchangeRateHandler(repo *repository.ExchangeRateRepository) *ExchangeRateHandler {
	return &ExchangeRateHandler{repo: repo}
}

// GetAll handles GET /api/exchange-rates
func (h *ExchangeRateHandler) GetAll(c *gin.Context) {
	rates, err := h.repo.GetAll(c.Request.Context())
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, rates)
}

// Create handles POST /api/exchange-rates
func (h *ExchangeRateHandler) Create(c *gin.Context) {
	var req models.CreateExchangeRateRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	rate, err := h.repo.Create(c.Request.Context(), req)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusCreated, rate)
}

// Delete handles DELETE /api/exchange-rates/:id
func (h *ExchangeRateHandler) Delete(c *gin.Context) {
	id := c.Param("id")
	err := h.repo.Delete(c.Request.Context(), id)
	if err != nil {
		if err.Error() == "exchange rate not found" {
			c.JSON(http.StatusNotFound, gin.H{"error": err.Error()})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Exchange rate deleted successfully"})
}
