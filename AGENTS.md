# Agent Guidelines for Daily Spending

This is a full-stack personal finance tracking application with a Go backend and React frontend.

## Project Structure

```
/Users/mbteamlead/projects/daily-spending/
├── back-end/          # Go API server (Gin framework)
│   ├── main.go        # Entry point
│   ├── handlers/      # HTTP handlers
│   ├── models/        # Data models
│   ├── repository/    # Database access layer
│   ├── services/      # Business logic
│   └── database/      # DB connection & migrations
└── web/               # React frontend (Vite + TypeScript)
    ├── src/
    │   ├── components/  # React components
    │   ├── utils/       # API client, helpers
    │   ├── types.ts     # TypeScript definitions
    │   └── App.tsx      # Main app component
    └── package.json
```

## Build Commands

### Backend (Go)
```bash
cd /Users/mbteamlead/projects/daily-spending/back-end
go build -o server                    # Build binary
go run main.go                        # Run dev server (port 8080)
go test ./...                         # Run all tests
go test ./repository -v               # Run specific package tests
go test -run TestFunctionName ./...   # Run single test
go fmt ./...                          # Format code
go vet ./...                          # Static analysis
```

### Frontend (React/TypeScript)
```bash
cd /Users/mbteamlead/projects/daily-spending/web
npm install                           # Install dependencies
npm run dev                           # Start dev server (port 5173)
npm run build                         # Production build
npm run lint                          # Run ESLint
npm run preview                       # Preview production build
```

## Code Style Guidelines

### Go (Backend)
- **Imports**: Group by standard library, then internal packages, then external
- **Naming**: PascalCase for exported, camelCase for internal, ALL_CAPS for constants
- **Error handling**: Wrap errors with context using `fmt.Errorf("...: %w", err)`
- **Structs**: Use struct tags for JSON/DB: `json:"field_name" db:"field_name"`
- **Types**: Define domain types (e.g., `type TransactionType string`)
- **Comments**: Add godoc comments for exported functions
- **Repository pattern**: All DB access goes through repository layer
- **Handler pattern**: HTTP handlers use Gin context, return JSON responses

### TypeScript/React (Frontend)
- **Imports**: React hooks first, then components, then utils/types
- **Types**: Define in `types.ts`, use interfaces for objects, types for unions
- **Components**: PascalCase filenames, functional components with hooks
- **Props**: Destructure in function parameters
- **State**: Use `useState`, `useEffect` for side effects
- **API calls**: Use centralized `api` object in `utils/api.ts`
- **Styling**: CSS classes in `index.css`, BEM-like naming
- **Strict mode**: TypeScript strict mode enabled, no implicit any

### General
- 2-space indentation (frontend), tabs (Go backend)
- No trailing whitespace
- Add newline at end of files
- Keep functions focused and small
- Prefer explicit types over `any`

## Architecture Patterns

### Backend
- Clean architecture: handlers → services → repository → database
- Dependency injection via constructor functions (e.g., `NewTransactionRepository`)
- Context-aware database operations
- Gin middleware for CORS

### Frontend
- Component-based architecture
- Centralized state in App.tsx, passed down as props
- API abstraction layer in `utils/api.ts`
- Type-safe API responses

## Environment Setup

Backend requires `.env` file with:
- `DATABASE_URL` - PostgreSQL connection string
- `SERVER_PORT` - Optional, defaults to 8080

Frontend uses `VITE_API_BASE_URL` for API endpoint.

## Testing

- Go: Standard `testing` package, table-driven tests preferred
- React: No test framework currently configured (Jest/Vitest can be added)
- Run `go test ./...` before committing backend changes
- Run `npm run lint` before committing frontend changes
