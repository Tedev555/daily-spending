---
name: Accounts and Investment Tracking
overview: Implement multi-account support and investment tracking system, including database schema, backend models/repositories/handlers, and frontend components for managing accounts and investment transactions.
todos: []
---

# Acc

ounts and Investment Tracking Implementation Plan

## Overview

This plan implements a comprehensive accounts and investment tracking system. It adds support for multiple accounts (checking, savings, investment, etc.), investment transaction tracking, portfolio management, and investment performance analytics.

## Architecture Overview

```mermaid
graph TB
    subgraph frontend[Frontend React/TypeScript]
        App[App.tsx]
        AccountForm[AccountForm Component]
        AccountList[AccountList Component]
        InvestmentForm[InvestmentForm Component]
        PortfolioView[PortfolioView Component]
        InvestmentSummary[InvestmentSummary Component]
    end
    
    subgraph backend[Backend Go]
        AccountHandler[AccountHandler]
        InvestmentHandler[InvestmentHandler]
        AccountRepo[AccountRepository]
        InvestmentRepo[InvestmentRepository]
        AccountModel[Account Model]
        InvestmentModel[Investment Models]
    end
    
    subgraph database[PostgreSQL]
        AccountsTable[accounts table]
        TransactionsTable[transactions table]
        InvestmentHoldingsTable[investment_holdings table]
        InvestmentTransactionsTable[investment_transactions table]
    end
    
    App --> AccountForm
    App --> AccountList
    App --> InvestmentForm
    App --> PortfolioView
    AccountForm --> AccountHandler
    AccountList --> AccountHandler
    InvestmentForm --> InvestmentHandler
    PortfolioView --> InvestmentHandler
    AccountHandler --> AccountRepo
    InvestmentHandler --> InvestmentRepo
    AccountRepo --> AccountsTable
    AccountRepo --> TransactionsTable
    InvestmentRepo --> InvestmentHoldingsTable
    InvestmentRepo --> InvestmentTransactionsTable
    InvestmentRepo --> TransactionsTable
```

## Phase 1: Database Schema

### 1.1 Create Accounts Table

**File**: `db/init/02_add_accounts.sql` (new migration file)

```sql
-- Accounts table
CREATE TABLE IF NOT EXISTS accounts (
    id TEXT PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    type VARCHAR(50) NOT NULL CHECK (type IN ('checking', 'savings', 'investment', 'credit', 'loan', 'cash')),
    balance DECIMAL(15, 2) DEFAULT 0,
    currency VARCHAR(3) DEFAULT 'LAK',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_accounts_type ON accounts(type);
```

### 1.2 Add Account Reference to Transactions

**File**: `db/init/02_add_accounts.sql`

```sql
-- Add account_id to transactions (nullable for backward compatibility)
ALTER TABLE transactions ADD COLUMN IF NOT EXISTS account_id TEXT REFERENCES accounts(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_transactions_account_id ON transactions(account_id);
```

### 1.3 Create Investment Holdings Table

**File**: `db/init/03_add_investments.sql` (new migration file)

```sql
-- Investment holdings table (current portfolio state)
CREATE TABLE IF NOT EXISTS investment_holdings (
    id TEXT PRIMARY KEY,
    account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
    symbol VARCHAR(20),
    name VARCHAR(255),
    quantity DECIMAL(15, 4) NOT NULL DEFAULT 0,
    average_cost_basis DECIMAL(15, 2) NOT NULL DEFAULT 0,
    current_price DECIMAL(15, 2),
    last_updated TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_investment_holdings_account_id ON investment_holdings(account_id);
CREATE INDEX IF NOT EXISTS idx_investment_holdings_symbol ON investment_holdings(symbol);
```

### 1.4 Create Investment Transactions Table

**File**: `db/init/03_add_investments.sql`

```sql
-- Investment transactions table (detailed transaction history)
CREATE TABLE IF NOT EXISTS investment_transactions (
    id TEXT PRIMARY KEY,
    account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
    transaction_id TEXT REFERENCES transactions(id) ON DELETE SET NULL,
    type VARCHAR(50) NOT NULL CHECK (type IN ('buy', 'sell', 'dividend', 'interest', 'fee', 'transfer_in', 'transfer_out')),
    symbol VARCHAR(20),
    quantity DECIMAL(15, 4),
    price_per_share DECIMAL(15, 2),
    total_amount DECIMAL(15, 2) NOT NULL,
    fees DECIMAL(15, 2) DEFAULT 0,
    realized_gain_loss DECIMAL(15, 2),
    date DATE NOT NULL,
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_investment_transactions_account_id ON investment_transactions(account_id);
CREATE INDEX IF NOT EXISTS idx_investment_transactions_date ON investment_transactions(date DESC);
CREATE INDEX IF NOT EXISTS idx_investment_transactions_symbol ON investment_transactions(symbol);
CREATE INDEX IF NOT EXISTS idx_investment_transactions_type ON investment_transactions(type);
```

### 1.5 Update Migrations Function

**File**: `back-end/database/migrations.go`Add migration execution for new SQL files in the `RunMigrations()` function.

## Phase 2: Backend Models

### 2.1 Account Model

**File**: `back-end/models/account.go` (new file)

```go
package models

import "time"

type AccountType string

const (
    AccountTypeChecking   AccountType = "checking"
    AccountTypeSavings    AccountType = "savings"
    AccountTypeInvestment AccountType = "investment"
    AccountTypeCredit     AccountType = "credit"
    AccountTypeLoan       AccountType = "loan"
    AccountTypeCash       AccountType = "cash"
)

type Account struct {
    ID        string      `json:"id" db:"id"`
    Name      string      `json:"name" db:"name"`
    Type      AccountType `json:"type" db:"type"`
    Balance   float64     `json:"balance" db:"balance"`
    Currency  string      `json:"currency" db:"currency"`
    CreatedAt time.Time   `json:"created_at" db:"created_at"`
    UpdatedAt time.Time   `json:"updated_at" db:"updated_at"`
}

type CreateAccountRequest struct {
    Name     string `json:"name" binding:"required"`
    Type     string `json:"type" binding:"required,oneof=checking savings investment credit loan cash"`
    Balance  float64 `json:"balance"`
    Currency string `json:"currency"`
}

type UpdateAccountRequest struct {
    Name     string  `json:"name"`
    Balance  *float64 `json:"balance"`
    Currency string  `json:"currency"`
}
```

### 2.2 Investment Models

**File**: `back-end/models/investment.go` (new file)

```go
package models

import "time"

type InvestmentTransactionType string

const (
    InvestmentTypeBuy         InvestmentTransactionType = "buy"
    InvestmentTypeSell        InvestmentTransactionType = "sell"
    InvestmentTypeDividend    InvestmentTransactionType = "dividend"
    InvestmentTypeInterest    InvestmentTransactionType = "interest"
    InvestmentTypeFee         InvestmentTransactionType = "fee"
    InvestmentTypeTransferIn  InvestmentTransactionType = "transfer_in"
    InvestmentTypeTransferOut InvestmentTransactionType = "transfer_out"
)

type InvestmentHolding struct {
    ID              string    `json:"id" db:"id"`
    AccountID       string    `json:"account_id" db:"account_id"`
    Symbol          *string   `json:"symbol,omitempty" db:"symbol"`
    Name            *string   `json:"name,omitempty" db:"name"`
    Quantity        float64   `json:"quantity" db:"quantity"`
    AverageCostBasis float64  `json:"average_cost_basis" db:"average_cost_basis"`
    CurrentPrice    *float64  `json:"current_price,omitempty" db:"current_price"`
    LastUpdated     *time.Time `json:"last_updated,omitempty" db:"last_updated"`
    CreatedAt       time.Time `json:"created_at" db:"created_at"`
    UpdatedAt       time.Time `json:"updated_at" db:"updated_at"`
}

type InvestmentTransaction struct {
    ID              string    `json:"id" db:"id"`
    AccountID       string    `json:"account_id" db:"account_id"`
    TransactionID   *string   `json:"transaction_id,omitempty" db:"transaction_id"`
    Type            InvestmentTransactionType `json:"type" db:"type"`
    Symbol          *string   `json:"symbol,omitempty" db:"symbol"`
    Quantity        *float64  `json:"quantity,omitempty" db:"quantity"`
    PricePerShare   *float64  `json:"price_per_share,omitempty" db:"price_per_share"`
    TotalAmount     float64   `json:"total_amount" db:"total_amount"`
    Fees            float64   `json:"fees" db:"fees"`
    RealizedGainLoss *float64 `json:"realized_gain_loss,omitempty" db:"realized_gain_loss"`
    Date            time.Time `json:"date" db:"date"`
    Notes           *string   `json:"notes,omitempty" db:"notes"`
    CreatedAt       time.Time `json:"created_at" db:"created_at"`
}

type CreateInvestmentTransactionRequest struct {
    AccountID     string  `json:"account_id" binding:"required"`
    TransactionID *string `json:"transaction_id,omitempty"`
    Type          string  `json:"type" binding:"required,oneof=buy sell dividend interest fee transfer_in transfer_out"`
    Symbol        *string `json:"symbol,omitempty"`
    Quantity      *float64 `json:"quantity,omitempty"`
    PricePerShare *float64 `json:"price_per_share,omitempty"`
    TotalAmount   float64  `json:"total_amount" binding:"required"`
    Fees          float64  `json:"fees"`
    Date          string   `json:"date" binding:"required"`
    Notes         *string  `json:"notes,omitempty"`
}

type InvestmentSummary struct {
    TotalInvested      float64 `json:"totalInvested"`
    CurrentValue       float64 `json:"currentValue"`
    TotalReturn        float64 `json:"totalReturn"`
    TotalReturnPercent float64 `json:"totalReturnPercent"`
    DividendsReceived  float64 `json:"dividendsReceived"`
    CapitalGains       float64 `json:"capitalGains"`
    CapitalLosses      float64 `json:"capitalLosses"`
    FeesPaid           float64 `json:"feesPaid"`
}
```

### 2.3 Update Transaction Model

**File**: `back-end/models/transaction.go`Add `AccountID` field to `Transaction` struct and update request models:

```go
type Transaction struct {
    // ... existing fields ...
    AccountID *string `json:"account_id,omitempty" db:"account_id"`
}

type CreateTransactionRequest struct {
    // ... existing fields ...
    AccountID *string `json:"account_id,omitempty"`
}

type UpdateTransactionRequest struct {
    // ... existing fields ...
    AccountID *string `json:"account_id,omitempty"`
}
```

## Phase 3: Backend Repositories

### 3.1 Account Repository

**File**: `back-end/repository/account_repository.go` (new file)Implement CRUD operations:

- `GetAll(ctx)` - Get all accounts
- `GetByID(ctx, id)` - Get account by ID
- `Create(ctx, req)` - Create new account
- `Update(ctx, id, req)` - Update account
- `Delete(ctx, id)` - Delete account
- `UpdateBalance(ctx, id, amount)` - Update account balance
- `GetByType(ctx, accountType)` - Get accounts by type

### 3.2 Investment Repository

**File**: `back-end/repository/investment_repository.go` (new file)Implement:

- `CreateInvestmentTransaction(ctx, req)` - Create investment transaction and update holdings
- `GetInvestmentTransactions(ctx, accountID, filters)` - Get investment transactions with filters
- `GetHoldings(ctx, accountID)` - Get current holdings for account
- `UpdateHolding(ctx, accountID, symbol, quantity, costBasis)` - Update or create holding
- `GetInvestmentSummary(ctx, accountID)` - Calculate investment summary metrics
- `GetPortfolioValue(ctx, accountID)` - Calculate current portfolio value

**Key Logic**: When processing buy/sell transactions, automatically update holdings table with average cost basis calculation.

## Phase 4: Backend Handlers

### 4.1 Account Handler

**File**: `back-end/handlers/account_handler.go` (new file)Implement REST endpoints:

- `GET /api/accounts` - List all accounts
- `GET /api/accounts/:id` - Get account by ID
- `POST /api/accounts` - Create account
- `PUT /api/accounts/:id` - Update account
- `DELETE /api/accounts/:id` - Delete account
- `GET /api/accounts/:id/balance` - Get account balance

### 4.2 Investment Handler

**File**: `back-end/handlers/investment_handler.go` (new file)Implement REST endpoints:

- `POST /api/investments/transactions` - Create investment transaction
- `GET /api/investments/transactions` - List investment transactions (with filters)
- `GET /api/investments/transactions/:id` - Get investment transaction
- `PUT /api/investments/transactions/:id` - Update investment transaction
- `DELETE /api/investments/transactions/:id` - Delete investment transaction
- `GET /api/investments/holdings` - Get all holdings (optionally filtered by account)
- `GET /api/investments/holdings/:accountId` - Get holdings for specific account
- `PUT /api/investments/holdings/:id` - Update holding (e.g., current price)
- `GET /api/investments/summary/:accountId` - Get investment summary for account
- `GET /api/investments/portfolio/:accountId` - Get portfolio view with current values

### 4.3 Update Transaction Handler

**File**: `back-end/handlers/transaction_handler.go`Update to handle `account_id` in create/update requests.

### 4.4 Update Main Router

**File**: `back-end/main.go`Add new route groups:

```go
// Account routes
accountHandler := handlers.NewAccountHandler(accountRepo)
api.GET("/accounts", accountHandler.GetAllAccounts)
api.GET("/accounts/:id", accountHandler.GetAccount)
api.POST("/accounts", accountHandler.CreateAccount)
api.PUT("/accounts/:id", accountHandler.UpdateAccount)
api.DELETE("/accounts/:id", accountHandler.DeleteAccount)

// Investment routes
investmentHandler := handlers.NewInvestmentHandler(investmentRepo, accountRepo)
api.POST("/investments/transactions", investmentHandler.CreateInvestmentTransaction)
// ... other investment routes
```

## Phase 5: Frontend Types

### 5.1 Update Types

**File**: `web/src/types.ts`Add new types:

```typescript
export type AccountType = 'checking' | 'savings' | 'investment' | 'credit' | 'loan' | 'cash';

export interface Account {
  id: string;
  name: string;
  type: AccountType;
  balance: number;
  currency: string;
  created_at: string;
  updated_at: string;
}

export type InvestmentTransactionType = 'buy' | 'sell' | 'dividend' | 'interest' | 'fee' | 'transfer_in' | 'transfer_out';

export interface InvestmentHolding {
  id: string;
  account_id: string;
  symbol?: string;
  name?: string;
  quantity: number;
  average_cost_basis: number;
  current_price?: number;
  last_updated?: string;
  created_at: string;
  updated_at: string;
}

export interface InvestmentTransaction {
  id: string;
  account_id: string;
  transaction_id?: string;
  type: InvestmentTransactionType;
  symbol?: string;
  quantity?: number;
  price_per_share?: number;
  total_amount: number;
  fees: number;
  realized_gain_loss?: number;
  date: string;
  notes?: string;
  created_at: string;
}

export interface InvestmentSummary {
  totalInvested: number;
  currentValue: number;
  totalReturn: number;
  totalReturnPercent: number;
  dividendsReceived: number;
  capitalGains: number;
  capitalLosses: number;
  feesPaid: number;
}

// Update Transaction interface
export interface Transaction {
  // ... existing fields ...
  account_id?: string;
}
```

## Phase 6: Frontend API Client

### 6.1 Update API Client

**File**: `web/src/utils/api.ts`Add account and investment API methods:

```typescript
// Account methods
async getAccounts(): Promise<Account[]>
async getAccount(id: string): Promise<Account>
async createAccount(data: CreateAccountRequest): Promise<Account>
async updateAccount(id: string, data: UpdateAccountRequest): Promise<Account>
async deleteAccount(id: string): Promise<void>

// Investment methods
async createInvestmentTransaction(data: CreateInvestmentTransactionRequest): Promise<InvestmentTransaction>
async getInvestmentTransactions(filters?: InvestmentFilters): Promise<InvestmentTransaction[]>
async getHoldings(accountId?: string): Promise<InvestmentHolding[]>
async updateHolding(id: string, data: UpdateHoldingRequest): Promise<InvestmentHolding>
async getInvestmentSummary(accountId: string): Promise<InvestmentSummary>
async getPortfolio(accountId: string): Promise<PortfolioView>
```

## Phase 7: Frontend Components

### 7.1 Account Management Components

**File**: `web/src/components/AccountForm.tsx` (new)

- Form for creating/editing accounts
- Account type selector
- Initial balance input

**File**: `web/src/components/AccountList.tsx` (new)

- List of all accounts with balances
- Account type badges
- Edit/delete actions
- Filter by account type

**File**: `web/src/components/AccountSelector.tsx` (new)

- Dropdown/select component for choosing account
- Used in transaction forms

### 7.2 Investment Components

**File**: `web/src/components/InvestmentTransactionForm.tsx` (new)

- Form for investment transactions (buy/sell/dividend/etc.)
- Symbol input with autocomplete
- Quantity and price inputs
- Fee input
- Account selector

**File**: `web/src/components/PortfolioView.tsx` (new)

- Table/grid showing current holdings
- Columns: Symbol, Name, Quantity, Avg Cost, Current Price, Total Value, Gain/Loss
- Grouped by account
- Total portfolio value

**File**: `web/src/components/InvestmentSummaryCard.tsx` (new)

- Display investment summary metrics
- Total invested, current value, returns, etc.
- Visual indicators for gains/losses

**File**: `web/src/components/InvestmentTransactionList.tsx` (new)

- List of investment transactions
- Filterable by account, type, symbol, date range
- Show realized gains/losses

### 7.3 Update Existing Components

**File**: `web/src/components/TransactionForm.tsx`

- Add account selector dropdown
- Load accounts on mount
- Include account_id in form submission

**File**: `web/src/App.tsx`

- Add account management section
- Add investment tracking section
- Add navigation/routing for different views
- Load accounts on mount

## Phase 8: Business Logic

### 8.1 Investment Transaction Processing

When processing investment transactions:**Buy Transaction**:

1. Create investment transaction record
2. Update or create holding:

- If holding exists: Calculate new average cost basis using weighted average
- If new: Create holding with cost basis = price per share

3. Update account balance (decrease by total_amount + fees)
4. Optionally create linked transaction record

**Sell Transaction**:

1. Calculate realized gain/loss: (price_per_share - average_cost_basis) * quantity
2. Create investment transaction with realized_gain_loss
3. Update holding: Reduce quantity, keep average_cost_basis
4. If quantity reaches 0, mark holding as closed or delete
5. Update account balance (increase by total_amount - fees)
6. Optionally create linked transaction record

**Dividend/Interest**:

1. Create investment transaction
2. Update account balance (increase)
3. Create linked income transaction

**Fee**:

1. Create investment transaction
2. Update account balance (decrease)
3. Optionally create linked spending transaction

### 8.2 Average Cost Basis Calculation

Formula for weighted average:

```javascript
new_avg_cost = ((old_quantity * old_avg_cost) + (new_quantity * new_price)) / (old_quantity + new_quantity)
```

## Phase 9: Testing Considerations

- Test account CRUD operations
- Test investment transaction creation and holding updates
- Test average cost basis calculations
- Test realized gain/loss calculations
- Test portfolio value calculations
- Test account balance updates
- Test transaction linking
- Test data integrity (cascading deletes, foreign keys)

## Phase 10: Migration Strategy

1. Create default "Cash" or "Default" account for existing transactions
2. Migrate existing transactions to have account_id (nullable initially)
3. Allow users to assign accounts to existing transactions
4. Provide migration script or UI to bulk-assign accounts

## Implementation Order

1. **Database schema** (Phase 1) - Foundation
2. **Backend models** (Phase 2) - Data structures
3. **Account repository & handler** (Phase 3.1, 4.1) - Basic account management
4. **Frontend account components** (Phase 7.1) - Account UI
5. **Update transaction model & form** (Phase 2.3, 7.3) - Link transactions to accounts
6. **Investment repository** (Phase 3.2) - Investment logic
7. **Investment handler** (Phase 4.2) - Investment API
8. **Investment frontend components** (Phase 7.2) - Investment UI
9. **Business logic refinement** (Phase 8) - Polish calculations
10. **Testing & migration** (Phase 9, 10) - Data migration and testing

## Key Files to Modify/Create

### Backend

- `back-end/models/account.go` (new)
- `back-end/models/investment.go` (new)
- `back-end/models/transaction.go` (modify)
- `back-end/repository/account_repository.go` (new)
- `back-end/repository/investment_repository.go` (new)
- `back-end/repository/transaction_repository.go` (modify)
- `back-end/handlers/account_handler.go` (new)
- `back-end/handlers/investment_handler.go` (new)
- `back-end/handlers/transaction_handler.go` (modify)
- `back-end/main.go` (modify)
- `back-end/database/migrations.go` (modify)
- `db/init/02_add_accounts.sql` (new)
- `db/init/03_add_investments.sql` (new)

### Frontend

- `web/src/types.ts` (modify)
- `web/src/utils/api.ts` (modify)
- `web/src/components/AccountForm.tsx` (new)
- `web/src/components/AccountList.tsx` (new)
- `web/src/components/AccountSelector.tsx` (new)
- `web/src/components/InvestmentTransactionForm.tsx` (new)
- `web/src/components/PortfolioView.tsx` (new)
- `web/src/components/InvestmentSummaryCard.tsx` (new)