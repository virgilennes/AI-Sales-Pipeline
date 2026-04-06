# Sales Pipeline Intelligence Dashboard

A locally-hosted web application that provides sales managers and representatives with real-time visibility into pipeline health, deal progression, revenue forecasting, and team performance metrics.
This application is for DEMO purposes only. Check the pre-recorded demo in the DEMO folder.

## Features

- **Pipeline Overview**: View all active deals organized by pipeline stage (Prospecting, Qualification, Proposal, Negotiation, Closed)
- **Pipeline Health Metrics**: Track total pipeline value, weighted pipeline, coverage ratio, conversion rates, and average days per stage
- **Stale Deal Identification**: Automatically flag deals with no activity in 14+ days
- **Revenue Forecasting**: Generate 90-day rolling forecasts with Best Case, Commit, and Most Likely scenarios
- **At-Risk Deal Detection**: Identify deals at risk of being lost based on activity, close date changes, and engagement scores
- **Team Performance**: View leaderboard with quota attainment, pipeline value, and activity metrics per sales rep
- **Role-Based Access Control**: Sales Reps see only their deals, Sales Managers see their team, Admins see all
- **CSV Import**: Import pipeline data from CSV files
- **Data Visualization**: Interactive charts for deal counts, forecasts, conversion funnels, and rep performance
- **Responsive Design**: Adapts to screen sizes from tablets to desktops (768px-1920px)
- **Offline Operation**: All data stored locally in SQLite with no cloud dependencies

## Technology Stack

### Frontend
- React 18 with TypeScript
- Material UI v5 for components
- Recharts for data visualizations
- React Query for state management
- Axios for API communication

### Backend
- Python 3.11+
- FastAPI 0.104+ for REST API
- SQLAlchemy 2.0+ ORM
- SQLite 3.40+ for local database
- Hypothesis for property-based testing

### Development
- Docker Compose for containerized local deployment
- pytest for backend testing
- Jest for frontend testing

## Prerequisites

- Docker and Docker Compose installed
- Git (for cloning the repository)

## Quick Start

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd sales-pipeline-dashboard
   ```

2. **Start the application with Docker Compose**
   ```bash
   docker-compose up
   ```

   This will:
   - Build and start the backend service on http://localhost:8000
   - Build and start the frontend service on http://localhost:3000
   - Create the SQLite database at `./data/pipeline.db`
   - Seed the database with demo data

3. **Access the application**
   - Open your browser to http://localhost:3000
   - Log in with one of the demo credentials below

## Demo User Credentials

The application is pre-seeded with demo users for testing:

### Sales Representatives
- Username: `rep_east_1` / Password: `password123`
- Username: `rep_west_1` / Password: `password123`
- Username: `rep_central_1` / Password: `password123`

### Sales Managers
- Username: `manager_east` / Password: `password123`
- Username: `manager_west` / Password: `password123`
- Username: `manager_central` / Password: `password123`

### Administrator
- Username: `admin` / Password: `password123`

## Manual Setup (Without Docker)

### Backend Setup

1. **Navigate to backend directory**
   ```bash
   cd backend
   ```

2. **Create virtual environment**
   ```bash
   python -m venv venv
   source venv/bin/activate  # On Windows: venv\Scripts\activate
   ```

3. **Install dependencies**
   ```bash
   pip install -r requirements.txt
   ```

4. **Initialize database**
   ```bash
   python -m app.init_db
   ```

   This script will:
   - Create all database tables if they don't exist
   - Seed the database with demo data on first run
   - Complete within 5 seconds
   - Be idempotent (safe to run multiple times)

   The script output will show:
   - Number of users, deals, and activities created
   - Number of stale and at-risk deals
   - Execution time
   - Demo login credentials

5. **Start the backend server**
   ```bash
   uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
   ```

   Backend will be available at http://localhost:8000

### Frontend Setup

1. **Navigate to frontend directory**
   ```bash
   cd frontend
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Start the development server**
   ```bash
   npm start
   ```

   Frontend will be available at http://localhost:3000

## CSV Import Format

To import pipeline data, prepare a CSV file with the following columns:

| Column | Type | Description | Example |
|--------|------|-------------|---------|
| deal_name | string | Name of the deal | "Acme Corp - Enterprise License" |
| value | decimal | Deal value in dollars | 50000.00 |
| owner | string | Username of the sales rep | "rep_east_1" |
| account | string | Account/company name | "Acme Corporation" |
| stage | string | Pipeline stage | "Proposal" |
| probability | integer | Win probability (0-100) | 75 |
| close_date | date | Expected close date | "2024-12-31" |
| region | string | Sales region | "East" |
| product_line | string | Product line | "Enterprise Software" |

**Valid Pipeline Stages**: Prospecting, Qualification, Proposal, Negotiation, Closed

**Example CSV**:
```csv
deal_name,value,owner,account,stage,probability,close_date,region,product_line
Acme Corp Deal,50000,rep_east_1,Acme Corporation,Proposal,75,2024-12-31,East,Enterprise Software
TechCo Upgrade,25000,rep_west_1,TechCo Inc,Qualification,50,2024-11-15,West,Cloud Services
```

## Database Reset

Administrators can reset the database to its original demo state:

1. Log in as an admin user
2. Navigate to the admin section
3. Click "Reset Database"
4. Confirm the action

This will delete all existing deals and activities and restore the original seeded demo data.

## API Documentation

Once the backend is running, access the interactive API documentation at:
- Swagger UI: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc

## Project Structure

```
sales-pipeline-dashboard/
├── backend/                 # Python FastAPI backend
│   ├── app/
│   │   ├── models/         # SQLAlchemy database models
│   │   ├── routers/        # API endpoint handlers
│   │   ├── services/       # Business logic services
│   │   ├── middleware/     # Authentication middleware
│   │   ├── database.py     # Database configuration
│   │   └── main.py         # FastAPI application entry point
│   ├── tests/              # Backend tests
│   ├── Dockerfile
│   └── requirements.txt
├── frontend/               # React TypeScript frontend
│   ├── src/
│   │   ├── components/    # React components
│   │   ├── pages/         # Page components
│   │   ├── services/      # API client services
│   │   ├── types/         # TypeScript interfaces
│   │   └── utils/         # Utility functions
│   ├── public/
│   ├── Dockerfile
│   └── package.json
├── data/                   # SQLite database storage
│   └── pipeline.db
├── docker-compose.yml
├── .gitignore
└── README.md
```

## Development

### Running Tests

**Backend Tests**:
```bash
cd backend
pytest tests/ -v --cov=app
```

**Frontend Tests**:
```bash
cd frontend
npm test
```

### Code Quality

**Backend Linting**:
```bash
cd backend
flake8 app/
black app/
```

**Frontend Linting**:
```bash
cd frontend
npm run lint
```

## Troubleshooting

### Port Already in Use

If ports 3000 or 8000 are already in use:

1. Stop the conflicting service
2. Or modify the ports in `docker-compose.yml`:
   ```yaml
   ports:
     - "3001:3000"  # Change frontend port
     - "8001:8000"  # Change backend port
   ```

### Database Connection Issues

If the database fails to connect:

1. Ensure the `./data` directory exists and is writable
2. Delete `./data/pipeline.db` and restart to recreate
3. Check Docker volume permissions

### Frontend Cannot Connect to Backend

If the frontend shows API connection errors:

1. Verify backend is running at http://localhost:8000
2. Check browser console for CORS errors
3. Ensure `REACT_APP_API_URL` environment variable is set correctly

### Docker Build Failures

If Docker builds fail:

1. Clear Docker cache: `docker-compose build --no-cache`
2. Remove old containers: `docker-compose down -v`
3. Rebuild: `docker-compose up --build`

## Performance Considerations

- Initial page load: < 2 seconds
- API response time: < 300ms for queries up to 100 deals
- Metrics calculations: < 500ms
- CSV import: < 10 seconds for 1000 records
- Chart rendering: < 1 second

## Security Notes

This application is designed for local deployment only:

- Passwords are hashed using industry-standard algorithms
- Session tokens are stored in memory (not persisted)
- No external network calls are made
- All data remains on your local machine
- RBAC enforces data access controls

**Important**: This is a demo application with default credentials. For production use, implement proper password management and authentication.

## License

[Your License Here]

## Support

For issues, questions, or contributions, please [contact information or repository issues link].
