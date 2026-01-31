package main

import (
	"daily-spending-api/database"
	"daily-spending-api/handlers"
	"daily-spending-api/repository"
	"daily-spending-api/services"
	"log"
	"os"

	"github.com/gin-contrib/cors"
	"github.com/gin-gonic/gin"
	"github.com/joho/godotenv"
)

func main() {
	// Load .env file if it exists
	_ = godotenv.Load()

	// Initialize database
	if err := database.InitDB(); err != nil {
		log.Fatalf("Failed to initialize database: %v", err)
	}
	defer database.CloseDB()

	// Run migrations
	if err := database.RunMigrations(); err != nil {
		log.Fatalf("Failed to run migrations: %v", err)
	}

	// Initialize repositories
	transactionRepo := repository.NewTransactionRepository(database.DB)
	accountRepo := repository.NewAccountRepository(database.DB)
	investmentRepo := repository.NewInvestmentRepository(database.DB, accountRepo, transactionRepo)
	settingsRepo := repository.NewUserSettingsRepository(database.DB)
	rateRepo := repository.NewExchangeRateRepository(database.DB)

	// Initialize services
	currencyService := services.NewCurrencyService(settingsRepo, rateRepo)

	// Initialize handlers
	transactionHandler := handlers.NewTransactionHandler(transactionRepo)
	summaryHandler := handlers.NewSummaryHandler(transactionRepo, accountRepo, currencyService)
	accountHandler := handlers.NewAccountHandler(accountRepo)
	investmentHandler := handlers.NewInvestmentHandler(investmentRepo, accountRepo)
	settingsHandler := handlers.NewUserSettingsHandler(settingsRepo)
	exchangeRateHandler := handlers.NewExchangeRateHandler(rateRepo)

	// Setup router
	router := gin.Default()

	// Configure CORS
	config := cors.DefaultConfig()
	config.AllowOrigins = []string{"http://localhost:5173", "http://localhost:3000", "http://127.0.0.1:5173", "http://localhost:3333"}
	config.AllowMethods = []string{"GET", "POST", "PUT", "DELETE", "OPTIONS"}
	config.AllowHeaders = []string{"Origin", "Content-Type", "Accept", "Authorization"}
	config.AllowCredentials = true
	router.Use(cors.New(config))

	// Health check endpoint
	router.GET("/health", func(c *gin.Context) {
		c.JSON(200, gin.H{"status": "ok"})
	})

	// API routes
	api := router.Group("/api")
	{
		// Transaction routes
		api.GET("/transactions", transactionHandler.GetAllTransactions)
		api.GET("/transactions/:id", transactionHandler.GetTransaction)
		api.POST("/transactions", transactionHandler.CreateTransaction)
		api.PUT("/transactions/:id", transactionHandler.UpdateTransaction)
		api.DELETE("/transactions/:id", transactionHandler.DeleteTransaction)
		api.GET("/transactions/summary", transactionHandler.GetCategorySummary)
		api.GET("/transactions/trends", transactionHandler.GetMonthlyTrends)

		// Summary route
		api.GET("/summary", summaryHandler.GetSummary)

		// Account routes
		api.GET("/accounts", accountHandler.GetAllAccounts)
		api.GET("/accounts/:id", accountHandler.GetAccount)
		api.POST("/accounts", accountHandler.CreateAccount)
		api.PUT("/accounts/:id", accountHandler.UpdateAccount)
		api.DELETE("/accounts/:id", accountHandler.DeleteAccount)
		api.GET("/accounts/:id/balance", accountHandler.GetAccountBalance)

		// Investment routes
		api.POST("/investments/transactions", investmentHandler.CreateInvestmentTransaction)
		api.GET("/investments/transactions", investmentHandler.GetInvestmentTransactions)
		api.GET("/investments/transactions/:id", investmentHandler.GetInvestmentTransaction)
		api.PUT("/investments/transactions/:id", investmentHandler.UpdateInvestmentTransaction)
		api.DELETE("/investments/transactions/:id", investmentHandler.DeleteInvestmentTransaction)
		api.GET("/investments/holdings", investmentHandler.GetHoldings)
		api.GET("/investments/holdings/:accountId", investmentHandler.GetHoldingsByAccount)
		api.PUT("/investments/holdings/:id", investmentHandler.UpdateHolding)
		api.GET("/investments/summary/:accountId", investmentHandler.GetInvestmentSummary)
		api.GET("/investments/portfolio/:accountId", investmentHandler.GetPortfolio)

		// Settings routes
		api.GET("/settings", settingsHandler.GetSettings)
		api.PUT("/settings", settingsHandler.UpdateSettings)

		// Exchange rate routes
		api.GET("/exchange-rates", exchangeRateHandler.GetAll)
		api.POST("/exchange-rates", exchangeRateHandler.Create)
		api.DELETE("/exchange-rates/:id", exchangeRateHandler.Delete)
	}

	// Get port from environment or use default
	port := os.Getenv("SERVER_PORT")
	if port == "" {
		port = "8080"
	}

	log.Printf("Server starting on port %s", port)
	if err := router.Run(":" + port); err != nil {
		log.Fatalf("Failed to start server: %v", err)
	}
}
