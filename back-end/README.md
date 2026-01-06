# Daily Spending API

Go backend API for the Daily Spending Tracker application.

## Prerequisites

- Go 1.21 or higher
- PostgreSQL database (running via Docker Compose in the `db` directory)

## Setup

1. Install dependencies:
```bash
go mod download
```

2. Copy the environment example file:
```bash
cp .env.example .env
```

3. Update `.env` if needed (defaults should work if database is running on port 5434):
```
DB_HOST=localhost
DB_PORT=5434
DB_USER=postgres
DB_PASSWORD=postgres
DB_NAME=daily_spending
SERVER_PORT=8080
```

4. Make sure the database is running:
```bash
cd ../db
docker-compose up -d
```

5. Run the server:
```bash
go run main.go
```

The API will be available at `http://localhost:8080`

## API Endpoints

### Health Check
- `GET /health` - Check if the server is running

### Transactions
- `GET /api/transactions` - Get all transactions
- `GET /api/transactions/:id` - Get a specific transaction
- `POST /api/transactions` - Create a new transaction
- `PUT /api/transactions/:id` - Update a transaction
- `DELETE /api/transactions/:id` - Delete a transaction

### Summary
- `GET /api/summary` - Get transaction summary (total income, total spending, balance)

## Request/Response Examples

### Create Transaction
```json
POST /api/transactions
{
  "type": "spending",
  "amount": 50.00,
  "description": "Groceries",
  "date": "2024-01-15",
  "category": "Food",
  "tags": ["grocery", "weekly"]
}
```

### Update Transaction
```json
PUT /api/transactions/:id
{
  "type": "spending",
  "amount": 55.00,
  "description": "Groceries",
  "date": "2024-01-15",
  "category": "Food",
  "tags": ["grocery", "weekly"]
}
```

## Database Schema

The migrations will automatically create the `transactions` table with the following structure:

- `id` (UUID) - Primary key
- `type` (VARCHAR) - Either 'income' or 'spending'
- `amount` (DECIMAL) - Transaction amount
- `description` (TEXT) - Transaction description
- `date` (DATE) - Transaction date
- `category` (VARCHAR) - Optional category
- `tags` (TEXT[]) - Array of tags
- `created_at` (TIMESTAMP) - Creation timestamp
- `updated_at` (TIMESTAMP) - Last update timestamp

## Development

The server uses:
- [Gin](https://gin-gonic.com/) - HTTP web framework
- [pgx](https://github.com/jackc/pgx) - PostgreSQL driver
- [CORS](https://github.com/gin-contrib/cors) - CORS middleware for front-end integration

