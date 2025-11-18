# Dyeing Unit Backend - Setup Guide

This guide will help you set up the backend server and database for the Dyeing Unit application.

## Prerequisites

Make sure you have these installed:
- Node.js (v18 or higher) - [Download](https://nodejs.org/)
- PostgreSQL (v14 or higher) - [Download](https://www.postgresql.org/download/)
- OR Docker Desktop (for easy database setup) - [Download](https://www.docker.com/products/docker-desktop)

## Quick Start Guide

### Option 1: Using Docker (Recommended - Easiest)

1. **Navigate to backend directory:**
```bash
cd /Users/maheshwari/Desktop/project-repo/dyeing_unit_backend
```

2. **Start PostgreSQL with Docker:**
```bash
docker-compose up -d
```

This will:
- Download PostgreSQL image
- Create and start a PostgreSQL container
- Create the `dyeing_unit_db` database
- Expose it on port 5432

3. **Run database migrations:**
```bash
npm run migrate
```

4. **Start the backend server:**
```bash
npm run dev
```

The backend will be running at `http://localhost:3001`

### Option 2: Using Local PostgreSQL

1. **Start PostgreSQL service:**

On macOS:
```bash
brew services start postgresql@14
```

On Linux:
```bash
sudo systemctl start postgresql
```

On Windows:
- Start PostgreSQL from the Services app

2. **Create the database:**
```bash
# Connect to PostgreSQL
psql -U postgres

# In the PostgreSQL prompt:
CREATE DATABASE dyeing_unit_db;
\q
```

3. **Update .env file** (if using different credentials):
```bash
cd /Users/maheshwari/Desktop/project-repo/dyeing_unit_backend
nano .env
```

Update these values if needed:
```
DB_HOST=localhost
DB_PORT=5432
DB_NAME=dyeing_unit_db
DB_USER=postgres
DB_PASSWORD=your_password_here
```

4. **Run migrations:**
```bash
npm run migrate
```

5. **Start the server:**
```bash
npm run dev
```

## Starting the Frontend

1. **Open a new terminal window**

2. **Navigate to frontend directory:**
```bash
cd /Users/maheshwari/Desktop/project-repo/dyeing_unit
```

3. **Start the frontend:**
```bash
npm run dev
```

The frontend will be running at `http://localhost:5173`

## Verify Everything is Working

1. **Check backend health:**
```bash
curl http://localhost:3001/health
```

You should see:
```json
{
  "status": "healthy",
  "timestamp": "2024-10-27T...",
  "database": "connected"
}
```

2. **Check API entries:**
```bash
curl http://localhost:3001/api/entries
```

You should see sample data.

3. **Open the frontend:**
- Go to http://localhost:5173
- You should see the Overview table with sample entries
- Click "Create Entry" to add a new record
- The entry should appear in the table immediately

## Testing the Complete Flow

1. **Create a new entry** in the frontend
2. **Refresh the page** - the entry should still be there (it's saved in the database)
3. **Check the database directly:**
```bash
psql -U postgres -d dyeing_unit_db -c "SELECT * FROM dyeing_entries ORDER BY created_at DESC LIMIT 5;"
```

## Troubleshooting

### Backend won't start

**Error: "Connection refused"**
- Make sure PostgreSQL is running
- Check credentials in `.env` file
- Try: `psql -U postgres` to test connection

**Error: "Port 3001 already in use"**
- Change PORT in `.env` file
- Update VITE_API_URL in frontend `.env` file

### Frontend can't connect to backend

**Error in browser console: "Failed to fetch"**
- Make sure backend is running on port 3001
- Check that CORS is enabled (it's configured by default)
- Verify `.env` file in frontend has correct API URL

### Database connection issues

**Using Docker:**
```bash
# Check if container is running
docker ps

# View container logs
docker-compose logs postgres

# Restart container
docker-compose restart

# Stop and remove (to start fresh)
docker-compose down -v
docker-compose up -d
```

**Using local PostgreSQL:**
```bash
# Check if PostgreSQL is running
pg_isready

# View PostgreSQL logs (macOS with Homebrew)
tail -f /usr/local/var/log/postgres.log
```

## Database Management

### View all entries
```bash
psql -U postgres -d dyeing_unit_db -c "SELECT * FROM dyeing_entries;"
```

### Reset database (delete all entries)
```bash
psql -U postgres -d dyeing_unit_db -c "TRUNCATE TABLE dyeing_entries RESTART IDENTITY;"
```

### Drop and recreate database
```bash
psql -U postgres -c "DROP DATABASE IF EXISTS dyeing_unit_db;"
psql -U postgres -c "CREATE DATABASE dyeing_unit_db;"
cd /Users/maheshwari/Desktop/project-repo/dyeing_unit_backend
npm run migrate
```

## Stopping Services

### Stop backend
Press `Ctrl+C` in the terminal running the backend

### Stop frontend
Press `Ctrl+C` in the terminal running the frontend

### Stop Docker PostgreSQL
```bash
cd /Users/maheshwari/Desktop/project-repo/dyeing_unit_backend
docker-compose down
```

To also remove the database volume:
```bash
docker-compose down -v
```

## Production Deployment

For production deployment, consider:
1. Use environment variables for sensitive data
2. Enable HTTPS
3. Use a managed PostgreSQL service (AWS RDS, Google Cloud SQL, etc.)
4. Add authentication/authorization
5. Implement rate limiting
6. Set up logging and monitoring

## API Documentation

See [README.md](./README.md) for complete API documentation.

## Support

If you encounter any issues:
1. Check the troubleshooting section above
2. Review backend logs in the terminal
3. Check browser console for frontend errors
4. Verify database connection with `psql`


