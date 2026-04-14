# Dyeing Unit Backend API

Backend API server for the Dyeing Unit Management System built with Node.js, Express, and PostgreSQL.

## Features

- ✅ RESTful API endpoints for dyeing entries
- ✅ PostgreSQL database integration
- ✅ CRUD operations (Create, Read, Update, Delete)
- ✅ Database migrations
- ✅ CORS enabled for frontend integration
- ✅ Environment-based configuration
- ✅ Error handling and validation
- ✅ WhatsApp Business API integration for daily reports

## Prerequisites

- Node.js (v18 or higher)
- PostgreSQL (v14 or higher)
- npm or yarn

## Installation

1. **Install dependencies:**
```bash
npm install
```

2. **Set up environment variables:**
```bash
cp .env.example .env
```

Edit `.env` file with your PostgreSQL credentials:
```env
PORT=3001
NODE_ENV=development

DB_HOST=localhost
DB_PORT=5432
DB_NAME=dyeing_unit_db
DB_USER=postgres
DB_PASSWORD=your_password

FRONTEND_URL=http://localhost:5173

# WhatsApp Business API Configuration
WHATSAPP_ACCESS_TOKEN=your_access_token_here
WHATSAPP_PHONE_NUMBER_ID=your_phone_number_id_here
WHATSAPP_API_VERSION=v21.0

# For daily report automation
REPORT_PHONE_NUMBER=1234567890
API_URL=http://localhost:3001
```

3. **Create the PostgreSQL database:**
```bash
# Connect to PostgreSQL
psql -U postgres

# Create database
CREATE DATABASE dyeing_unit_db;

# Exit psql
\q
```

4. **Run database migrations:**
```bash
npm run migrate
```

This will create the necessary tables and seed sample data.

## Running the Server

### Development mode (with auto-reload):
```bash
npm run dev
```

### Production mode:
```bash
npm start
```

The server will start on `http://localhost:3001`

## API Endpoints

### Health Check
```
GET /health
```
Returns server and database status.

### Entries

#### Get all entries
```
GET /api/entries
```
Returns all dyeing entries ordered by date (newest first).

**Response:**
```json
{
  "success": true,
  "count": 2,
  "data": [
    {
      "id": 1,
      "date": "2024-10-27",
      "machine": "Machine A1",
      "color": "Navy Blue",
      "customer": "ABC Textiles",
      "dcNo": "DC001",
      "weight": "500 kg",
      "loadingTime": "08:00:00",
      "unloadingTime": "16:00:00",
      "totalHours": "8",
      "process": "Reactive Dyeing",
      "remarks": "Standard process completed",
      "createdAt": "2024-10-27T10:00:00.000Z",
      "updatedAt": "2024-10-27T10:00:00.000Z"
    }
  ]
}
```

#### Get single entry
```
GET /api/entries/:id
```
Returns a specific entry by ID.

#### Create new entry
```
POST /api/entries
```

**Request Body:**
```json
{
  "date": "2024-10-27",
  "machine": "Machine A1",
  "color": "Navy Blue",
  "customer": "ABC Textiles",
  "dcNo": "DC001",
  "weight": "500 kg",
  "loadingTime": "08:00",
  "unloadingTime": "16:00",
  "totalHours": "8",
  "process": "Reactive Dyeing",
  "remarks": "Standard process completed"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Entry created successfully",
  "data": { /* created entry */ }
}
```

#### Update entry
```
PUT /api/entries/:id
```

**Request Body:** Same as POST

#### Delete entry
```
DELETE /api/entries/:id
```

**Response:**
```json
{
  "success": true,
  "message": "Entry deleted successfully"
}
```

### Reports

#### Get daily report
```
GET /api/reports/daily?date=2024-01-15
```
Returns all entries for a specific date (defaults to today).

**Response:**
```json
{
  "success": true,
  "date": "2024-01-15",
  "count": 5,
  "data": [ /* array of entries */ ]
}
```

#### Send daily report via WhatsApp
```
POST /api/reports/daily/whatsapp
```

**Request Body:**
```json
{
  "date": "2024-01-15",
  "phoneNumber": "1234567890"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Daily report sent via WhatsApp",
  "date": "2024-01-15",
  "entriesCount": 5,
  "messageId": "wamid.xxx"
}
```

### WhatsApp

#### Check WhatsApp API status
```
GET /api/whatsapp/status
```
Returns WhatsApp Business API connection status.

## Database Schema

### dyeing_entries table

| Column          | Type          | Description                    |
|-----------------|---------------|--------------------------------|
| id              | SERIAL        | Primary key                    |
| entry_date      | DATE          | Date of the dyeing process     |
| machine         | VARCHAR(100)  | Machine name/number            |
| color           | VARCHAR(100)  | Color being dyed               |
| customer        | VARCHAR(200)  | Customer name                  |
| dc_no           | VARCHAR(100)  | Delivery challan number        |
| weight          | VARCHAR(50)   | Weight of material             |
| loading_time    | TIME          | Process start time             |
| unloading_time  | TIME          | Process end time               |
| total_hours     | VARCHAR(20)   | Total hours taken              |
| process         | VARCHAR(150)  | Type of dyeing process         |
| remarks         | TEXT          | Additional notes               |
| created_at      | TIMESTAMP     | Record creation timestamp      |
| updated_at      | TIMESTAMP     | Record update timestamp        |

## Project Structure

```
dyeing_unit_backend/
├── config/
│   └── database.js          # Database configuration
├── migrations/
│   ├── 001_create_dyeing_entries_table.sql
│   ├── 002_seed_sample_data.sql
│   └── migrate.js           # Migration runner
├── routes/
│   ├── entries.js           # Entry routes
│   ├── analytics.js         # Analytics routes
│   ├── config.js            # Config routes
│   └── reports.js           # Reports and WhatsApp routes
├── services/
│   └── whatsapp.service.js  # WhatsApp Business API service
├── scripts/
│   └── send-daily-report.js  # Daily report automation script
├── .env                     # Environment variables
├── .env.example             # Example env file
├── .gitignore
├── index.js                 # Main server file
├── package.json
└── README.md
```

## Testing the API

You can test the API using:

1. **cURL:**
```bash
# Get all entries
curl http://localhost:3001/api/entries

# Create new entry
curl -X POST http://localhost:3001/api/entries \
  -H "Content-Type: application/json" \
  -d '{
    "date": "2024-10-27",
    "machine": "Machine A1",
    "color": "Navy Blue",
    "customer": "ABC Textiles",
    "dcNo": "DC001",
    "weight": "500 kg",
    "loadingTime": "08:00",
    "unloadingTime": "16:00",
    "totalHours": "8",
    "process": "Reactive Dyeing",
    "remarks": "Test entry"
  }'
```

2. **Postman** or **Insomnia** - Import the endpoints and test

3. **Frontend** - Connect your React frontend

## Connecting to Frontend

Update your frontend to connect to this backend:

```typescript
// src/services/api.ts
const API_BASE_URL = 'http://localhost:3001/api';

export const fetchEntries = async () => {
  const response = await fetch(`${API_BASE_URL}/entries`);
  return response.json();
};

export const createEntry = async (entry) => {
  const response = await fetch(`${API_BASE_URL}/entries`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(entry)
  });
  return response.json();
};
```

## WhatsApp Integration

### Setup WhatsApp Business API

1. **Create Meta Business Account:**
   - Go to https://business.facebook.com
   - Create or use an existing Business Account

2. **Create WhatsApp Business App:**
   - Go to https://developers.facebook.com
   - Create a new app
   - Add WhatsApp product

3. **Get Credentials:**
   - Access Token: From App Dashboard → WhatsApp → API Setup
   - Phone Number ID: From App Dashboard → WhatsApp → API Setup

4. **Add Environment Variables:**
   ```env
   WHATSAPP_ACCESS_TOKEN=your_access_token
   WHATSAPP_PHONE_NUMBER_ID=your_phone_number_id
   WHATSAPP_API_VERSION=v21.0
   ```

### Sending Daily Reports

#### Manual Send:
```bash
curl -X POST http://localhost:3001/api/reports/daily/whatsapp \
  -H "Content-Type: application/json" \
  -d '{
    "phoneNumber": "1234567890"
  }'
```

#### Automated Daily Reports:
Use the provided script with cron:

```bash
# Add to crontab (runs daily at 6 PM)
0 18 * * * cd /path/to/dyeing_unit_backend && node scripts/send-daily-report.js
```

Make sure to set `REPORT_PHONE_NUMBER` in your `.env` file.

### Phone Number Format
- Use numbers without `+` or spaces (e.g., `1234567890`)
- Include country code (e.g., `911234567890` for India)

## Troubleshooting

### Database connection errors:
- Verify PostgreSQL is running: `pg_isready`
- Check credentials in `.env`
- Ensure database exists: `psql -U postgres -l`

### Port already in use:
- Change PORT in `.env`
- Or kill process: `lsof -ti:3001 | xargs kill`

### WhatsApp API errors:
- Verify access token is valid and not expired
- Check phone number ID is correct
- Check Meta Business Manager for API rate limits
- Ensure phone numbers are in correct format (no + or spaces)

## License

MIT

