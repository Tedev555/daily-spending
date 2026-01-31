# Daily Spending Tracker

A full-stack personal finance tracking application with a Go backend and React frontend.

## Overview

Daily Spending Tracker helps you monitor your income, expenses, investments, and accounts across multiple currencies. Track transactions, view spending summaries, manage investment portfolios, and analyze financial trends.

## Features

- **Transaction Management**: Add, edit, and delete income and spending transactions
- **Multi-Currency Support**: Track transactions in different currencies with exchange rates
- **Account Management**: Manage multiple accounts with balances
- **Investment Tracking**: Monitor investments and holdings
- **Financial Summary**: View real-time balance, income, and spending totals
- **Category Analysis**: Break down spending by category
- **Monthly Trends**: Visualize spending patterns over time
- **Responsive UI**: Modern React interface with charts and data visualization

## Tech Stack

### Backend (Go)
- **Gin** - HTTP web framework
- **PostgreSQL** - Database (via pgx driver)
- **CORS** - Cross-origin resource sharing support

### Frontend (React + TypeScript)
- **React 18** - UI library
- **Vite** - Build tool and dev server
- **TypeScript** - Type safety
- **Recharts** - Data visualization
- **date-fns** - Date manipulation

### Database
- **PostgreSQL** - Primary database
- **Docker Compose** - Database containerization

## Project Structure

```
daily-spending/
├── back-end/          # Go API server
│   ├── main.go        # Entry point
│   ├── handlers/      # HTTP handlers
│   ├── models/        # Data models
│   ├── repository/    # Database access layer
│   ├── services/      # Business logic
│   └── database/      # DB connection & migrations
├── web/               # React frontend
│   ├── src/
│   │   ├── components/  # React components
│   │   ├── utils/       # API client, helpers
│   │   ├── types.ts     # TypeScript definitions
│   │   └── App.tsx      # Main app component
│   └── package.json
└── db/                # PostgreSQL Docker setup
    ├── docker-compose.yml
    └── init/
```

## Quick Start

### Prerequisites

- Go 1.21 or higher
- Node.js 18 or higher
- Docker and Docker Compose

### 1. Start the Database

```bash
cd db
docker-compose up -d
```

### 2. Start the Backend

```bash
cd back-end
cp .env.example .env  # Edit if needed
go mod download
go run main.go
```

The API will be available at `http://localhost:8080`

### 3. Start the Frontend

```bash
cd web
npm install
npm run dev
```

The app will be available at `http://localhost:5173`

## API Endpoints

### Health
- `GET /health` - Server health check

### Transactions
- `GET /api/transactions` - List all transactions
- `GET /api/transactions/:id` - Get specific transaction
- `POST /api/transactions` - Create transaction
- `PUT /api/transactions/:id` - Update transaction
- `DELETE /api/transactions/:id` - Delete transaction
- `GET /api/transactions/summary` - Category summary
- `GET /api/transactions/trends` - Monthly trends

### Accounts
- `GET /api/accounts` - List all accounts
- `POST /api/accounts` - Create account
- `PUT /api/accounts/:id` - Update account
- `DELETE /api/accounts/:id` - Delete account
- `GET /api/accounts/:id/balance` - Get account balance

### Investments
- `GET /api/investments/holdings` - List all holdings
- `GET /api/investments/portfolio/:accountId` - Portfolio for account
- `POST /api/investments/transactions` - Create investment transaction

### Summary
- `GET /api/summary` - Financial summary (income, spending, balance)

### Settings
- `GET /api/settings` - Get user settings
- `PUT /api/settings` - Update settings

### Exchange Rates
- `GET /api/exchange-rates` - List exchange rates
- `POST /api/exchange-rates` - Add exchange rate

## Development

### Backend Commands

```bash
cd back-end
go build -o server                    # Build binary
go run main.go                        # Run dev server
go test ./...                         # Run all tests
go fmt ./...                          # Format code
go vet ./...                          # Static analysis
```

### Frontend Commands

```bash
cd web
npm run dev                           # Start dev server
npm run build                         # Production build
npm run lint                          # Run ESLint
npm run preview                       # Preview production build
```

### Database Commands

```bash
cd db
docker-compose up -d                  # Start database
docker-compose down                   # Stop database
docker-compose logs -f postgres       # View logs
docker-compose exec postgres psql -U postgres -d daily_spending  # Connect
```

## Environment Variables

### Backend (.env)
```
DB_HOST=localhost
DB_PORT=5434
DB_USER=postgres
DB_PASSWORD=postgres
DB_NAME=daily_spending
SERVER_PORT=8080
```

### Frontend
Set `VITE_API_BASE_URL` to point to the backend API (defaults to `http://localhost:8080`)

## License

MIT
