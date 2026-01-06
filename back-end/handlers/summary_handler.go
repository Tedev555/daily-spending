package handlers

import (
	"daily-spending-api/repository"
	"net/http"

	"github.com/gin-gonic/gin"
)

type SummaryHandler struct {
	repo *repository.TransactionRepository
}

func NewSummaryHandler(repo *repository.TransactionRepository) *SummaryHandler {
	return &SummaryHandler{repo: repo}
}

// GetSummary handles GET /api/summary
func (h *SummaryHandler) GetSummary(c *gin.Context) {
	summary, err := h.repo.GetSummary(c.Request.Context())
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, summary)
}

