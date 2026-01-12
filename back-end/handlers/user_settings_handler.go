package handlers

import (
	"daily-spending-api/models"
	"daily-spending-api/repository"
	"net/http"

	"github.com/gin-gonic/gin"
)

type UserSettingsHandler struct {
	repo *repository.UserSettingsRepository
}

func NewUserSettingsHandler(repo *repository.UserSettingsRepository) *UserSettingsHandler {
	return &UserSettingsHandler{repo: repo}
}

// GetSettings handles GET /api/settings
func (h *UserSettingsHandler) GetSettings(c *gin.Context) {
	settings, err := h.repo.Get(c.Request.Context())
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, settings)
}

// UpdateSettings handles PUT /api/settings
func (h *UserSettingsHandler) UpdateSettings(c *gin.Context) {
	var req models.UpdateUserSettingsRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	settings, err := h.repo.Update(c.Request.Context(), req)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, settings)
}
