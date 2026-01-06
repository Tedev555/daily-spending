package main

import (
	"context"
	"daily-spending-api/database"
	"encoding/json"
	"fmt"
	"log"
	"os"
	"time"
)

type ImportTransaction struct {
	ID          string    `json:"id"`
	Type        string    `json:"type"`
	Amount      float64   `json:"amount"`
	Description string    `json:"description"`
	Category    *string   `json:"category,omitempty"`
	Date        time.Time `json:"date"`
	Tags        []string  `json:"tags,omitempty"`
}

func main() {
	// Initialize database
	if err := database.InitDB(); err != nil {
		log.Fatalf("Failed to initialize database: %v", err)
	}
	defer database.CloseDB()

	// Run migrations to ensure schema is up to date
	log.Println("Running migrations...")
	if err := database.RunMigrations(); err != nil {
		log.Fatalf("Failed to run migrations: %v", err)
	}
	log.Println("Migrations completed successfully")

	// Check if JSON file path is provided
	if len(os.Args) < 2 {
		log.Fatal("Usage: go run main.go <path-to-json-file>")
	}

	jsonFilePath := os.Args[1]

	// Read JSON file
	data, err := os.ReadFile(jsonFilePath)
	if err != nil {
		log.Fatalf("Failed to read JSON file: %v", err)
	}

	// Parse JSON
	var transactions []ImportTransaction
	if err := json.Unmarshal(data, &transactions); err != nil {
		log.Fatalf("Failed to parse JSON: %v", err)
	}

	// Import transactions
	ctx := context.Background()
	imported := 0
	skipped := 0
	errors := 0

	for _, tx := range transactions {
		// Check if transaction already exists
		var exists bool
		err := database.DB.QueryRow(ctx, "SELECT EXISTS(SELECT 1 FROM transactions WHERE id = $1)", tx.ID).Scan(&exists)
		if err != nil {
			log.Printf("Error checking if transaction exists (ID: %s): %v", tx.ID, err)
			errors++
			continue
		}

		if exists {
			log.Printf("Transaction with ID %s already exists, skipping...", tx.ID)
			skipped++
			continue
		}

		// Prepare tags
		var tags []string
		if tx.Tags != nil {
			tags = tx.Tags
		}

		// Insert transaction
		now := time.Now()
		_, err = database.DB.Exec(ctx, `
			INSERT INTO transactions (id, type, amount, description, date, category, tags, created_at, updated_at)
			VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
			ON CONFLICT (id) DO NOTHING
		`, tx.ID, tx.Type, tx.Amount, tx.Description, tx.Date, tx.Category, tags, now, now)

		if err != nil {
			log.Printf("Error inserting transaction (ID: %s): %v", tx.ID, err)
			errors++
			continue
		}

		imported++
		log.Printf("Imported transaction: %s - %s (%.2f)", tx.ID, tx.Description, tx.Amount)
	}

	fmt.Printf("\nImport completed:\n")
	fmt.Printf("  Imported: %d\n", imported)
	fmt.Printf("  Skipped:  %d\n", skipped)
	fmt.Printf("  Errors:   %d\n", errors)
}

