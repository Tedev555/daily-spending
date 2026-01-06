# Database Setup

This directory contains the PostgreSQL database configuration and data.

## Usage

### Start the database
```bash
docker-compose up -d
```

### Stop the database
```bash
docker-compose down
```

### View database logs
```bash
docker-compose logs -f postgres
```

### Connect to the database
```bash
docker-compose exec postgres psql -U postgres -d daily_spending
```

## Connection Details

- **Host**: localhost
- **Port**: 5434
- **Database**: daily_spending
- **Username**: postgres
- **Password**: postgres

⚠️ **Note**: Change the default password in production!

## Initialization Scripts

Place any SQL initialization scripts in the `init/` directory. They will be executed automatically when the database is first created.

## Data Persistence

Database data is stored in the `data/` directory, which is gitignored to prevent committing database files.

