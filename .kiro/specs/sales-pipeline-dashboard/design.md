# Design Document: Sales Pipeline Intelligence Dashboard

## Overview

The Sales Pipeline Intelligence Dashboard is a locally-hosted web application that provides real-time visibility into sales pipeline health, deal progression, and team performance. The system uses a three-tier architecture with a React frontend, FastAPI backend, and SQLite database, all running on localhost without external dependencies.

### Key Design Principles

- **Local-First Architecture**: All data storage and processing occurs locally with no cloud dependencies
- **Role-Based Access**: Data visibility is controlled by user roles (Sales Rep, Sales Manager, Admin)
- **Performance-Optimized**: Sub-second response times for all user interactions
- **Responsive Design**: Adapts to screen sizes from tablets to desktops (768px-1920px)
- **Data Integrity**: Strong validation and referential integrity throughout the data pipeline

### Technology Stack

- **Frontend**: React 18 with TypeScript, Material UI v5, Recharts for visualizations
- **Backend**: Python 3.11+, FastAPI 0.104+, SQLAlchemy 2.0+ ORM
- **Database**: SQLite 3.40+
- **Authentication**: Session-based with in-memory session store
- **Development**: Docker Compose for containerized local deployment

## Architecture

### System Architecture

The application follows a traditional three-tier architecture optimized for local deployment:

```
┌─────────────────────────────────────────────────────────────┐
│                         Browser                              │
│  ┌───────────────────────────────────────────────────────┐  │
│  │         React Frontend (localhost:3000)               │  │
│  │  - Material UI Components                             │  │
│  │  - Recharts Visualizations                            │  │
│  │  - React Query for State Management                   │  │
│  └───────────────────────────────────────────────────────┘  │
└──────────────────────┬──────────────────────────────────────┘
                       │ HTTP/JSON
                       │ (REST API)
┌──────────────────────▼──────────────────────────────────────┐
│         FastAPI Backend (localhost:8000)                     │
│  ┌────────────────┐  ┌────────────────┐  ┌──────────────┐  │
│  │  Auth Layer    │  │  API Routes    │  │  Business    │  │
│  │  - Session Mgmt│  │  - Deals       │  │  Logic       │  │
│  │  - RBAC        │  │  - Metrics     │  │  - Metrics   │  │
│  │                │  │  - Users       │  │  - Forecasts │  │
│  └────────────────┘  └────────────────┘  └──────────────┘  │
│                           │                                  │
│                           │ SQLAlchemy ORM                   │
│                           ▼                                  │
│  ┌───────────────────────────────────────────────────────┐  │
│  │              SQLite Database                          │  │
│  │              ./data/pipeline.db                       │  │
│  └───────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────┘
```

### Component Responsibilities

**Frontend (React)**
- Render responsive UI components using Material UI
- Manage client-side state with React Query
- Handle user interactions and form validation
- Visualize data using Recharts library
- Implement filtering and pagination logic
- Manage session tokens in localStorage

**Backend (FastAPI)**
- Expose RESTful API endpoints
- Enforce authentication and authorization
- Execute business logic for metrics and forecasts
- Validate and parse CSV imports
- Query and persist data via SQLAlchemy ORM
- Maintain in-memory session store

**Database (SQLite)**
- Store deals, activities, users, and sessions
- Enforce referential integrity with foreign keys
- Provide indexed queries for performance
- Support file-based persistence at ./data/pipeline.db

### Authentication Flow

```
1. User submits credentials → POST /api/auth/login
2. Backend validates credentials against users table
3. Backend creates session record with UUID token
4. Backend stores session in memory (dict) and returns token
5. Frontend stores token in localStorage
6. Frontend includes token in Authorization header for all requests
7. Backend middleware validates token on each request
8. Backend retrieves user role and applies RBAC filters
```

### Data Flow for Pipeline View

```
1. User opens dashboard → Frontend requests GET /api/deals?filters=...
2. Backend validates session token
3. Backend applies RBAC filters based on user role
4. Backend queries deals table with filters and joins
5. Backend calculates derived metrics (weighted pipeline, coverage ratio)
6. Backend formats response as JSON
7. Frontend receives data and updates React Query cache
8. Frontend renders pipeline stages with deal cards
9. Frontend renders metrics dashboard with calculated values
```

## Components and Interfaces

### Frontend Components

#### Page Components

**DashboardPage**
- Top-level container for authenticated dashboard view
- Manages filter state and passes to child components
- Coordinates data fetching with React Query
- Renders: FilterBar, PipelineView, MetricsPanel, ChartsSection

**LoginPage**
- Renders login form with username/password fields
- Handles authentication submission
- Redirects to dashboard on success
- Displays error messages on failure

#### Feature Components

**FilterBar**
- Renders filter controls for sales rep, region, product line, date range
- Emits filter change events to parent
- Supports multi-filter combinations
- Includes reset filters button

**PipelineView**
- Renders five columns for pipeline stages
- Each column contains DealCard components
- Implements drag-and-drop for stage changes (future enhancement)
- Shows deal count and total value per stage

**DealCard**
- Displays deal name, value, owner, account, close date, probability
- Shows stale deal indicator if no activity in 14+ days
- Shows at-risk indicator with risk factors
- Clickable to show deal details modal

**MetricsPanel**
- Displays key metrics: total pipeline, weighted pipeline, coverage ratio
- Shows conversion rates between stages
- Shows average days in each stage
- Shows stale deal count
- Updates within 500ms when filters change

**ForecastSection**
- Displays three forecast scenarios: Best Case, Commit, Most Likely
- Shows 90-day rolling forecast
- Compares forecast to quota with visual indicator
- Renders 30-day trend line chart

**AtRiskDealsSection**
- Lists deals flagged as at-risk
- Shows specific risk factors for each deal
- Displays deal velocity metric
- Shows win/loss analysis by competitor, deal size, rep

**TeamLeaderboard**
- Displays sortable table of sales reps
- Shows pipeline value, quota attainment, deals closed
- Shows activity metrics (calls, emails, meetings)
- Highlights coaching flags for reps below 70% attainment
- Clickable rows to show rep detail view

**ChartsSection**
- Renders bar chart for deal count by stage
- Renders line chart for forecast trends
- Renders funnel chart for conversion rates
- Renders horizontal bar chart for rep performance
- All charts update within 500ms on filter changes

**CSVImportDialog**
- File upload interface for CSV imports
- Shows validation errors with specific row/field details
- Displays progress indicator during import
- Shows success message with import count

**DataResetDialog**
- Confirmation dialog for database reset
- Admin-only access
- Shows warning about data loss
- Triggers reset and refreshes dashboard

#### Shared Components

**LoadingSpinner**
- Displays during data fetching
- Centered overlay with spinner animation

**ErrorBoundary**
- Catches React errors and displays fallback UI
- Logs errors for debugging

### Backend API Endpoints

#### Authentication Endpoints

**POST /api/auth/login**
- Request: `{ username: string, password: string }`
- Response: `{ token: string, user: { id, username, role, region } }`
- Creates session and returns token
- Returns 401 for invalid credentials

**POST /api/auth/logout**
- Request: Authorization header with token
- Response: `{ success: boolean }`
- Terminates session

#### Deal Endpoints

**GET /api/deals**
- Query params: `rep_id`, `region`, `product_line`, `start_date`, `end_date`, `page`, `limit`
- Response: `{ deals: Deal[], total: number, page: number }`
- Applies RBAC filters based on user role
- Returns paginated results (default 50 per page)
- Includes related activity data

**GET /api/deals/:id**
- Response: `{ deal: Deal, activities: Activity[] }`
- Returns 404 if deal not found or unauthorized

**POST /api/deals/import**
- Request: multipart/form-data with CSV file
- Response: `{ imported_count: number, errors: string[] }`
- Validates CSV format and data
- Returns 400 with validation errors if invalid

#### Metrics Endpoints

**GET /api/metrics/pipeline**
- Query params: same filters as /api/deals
- Response: `{ total_value, weighted_pipeline, coverage_ratio, conversion_rates, avg_days_per_stage, stale_count }`
- Calculates metrics based on filtered deals
- Returns within 300ms

**GET /api/metrics/forecast**
- Query params: same filters as /api/deals
- Response: `{ best_case, commit, most_likely, quota, trend_data }`
- Calculates 90-day rolling forecast
- Includes 30-day historical trend

**GET /api/metrics/at-risk**
- Query params: same filters as /api/deals
- Response: `{ at_risk_deals: Deal[], deal_velocity, win_loss_analysis }`
- Identifies deals meeting at-risk criteria
- Calculates velocity and win/loss stats

**GET /api/metrics/team**
- Query params: `region` (for managers)
- Response: `{ leaderboard: RepMetrics[] }`
- Returns rep performance metrics
- Sorted by quota attainment descending
- Applies RBAC filters

#### Admin Endpoints

**POST /api/admin/reset**
- Request: Authorization header (Admin only)
- Response: `{ success: boolean, message: string }`
- Deletes all deals and activities
- Re-runs seeding script
- Returns 403 if not admin

**POST /api/admin/seed**
- Request: Authorization header (Admin only)
- Response: `{ success: boolean, deals_created: number }`
- Populates database with mock data
- Idempotent (can run multiple times)

### Backend Service Layer

**AuthService**
- `validate_credentials(username, password) -> User | None`
- `create_session(user_id) -> str` (returns token)
- `validate_session(token) -> User | None`
- `terminate_session(token) -> bool`

**DealService**
- `get_deals(filters, user) -> List[Deal]`
- `get_deal_by_id(deal_id, user) -> Deal | None`
- `import_deals_from_csv(file, user) -> ImportResult`
- `apply_rbac_filters(query, user) -> Query`

**MetricsService**
- `calculate_pipeline_metrics(filters, user) -> PipelineMetrics`
- `calculate_forecast(filters, user) -> ForecastMetrics`
- `identify_at_risk_deals(filters, user) -> AtRiskMetrics`
- `calculate_team_metrics(filters, user) -> TeamMetrics`

**CSVParser**
- `parse_csv(file) -> List[DealData] | ValidationError`
- `validate_row(row) -> ValidationResult`
- `format_deal_to_json(deal) -> dict`

**SeedService**
- `seed_database() -> SeedResult`
- `reset_database() -> bool`

## Data Models

### Database Schema

#### Users Table

```sql
CREATE TABLE users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL CHECK(role IN ('sales_rep', 'sales_manager', 'admin')),
    region TEXT,
    quota DECIMAL(12, 2),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_users_username ON users(username);
```

#### Deals Table

```sql
CREATE TABLE deals (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    deal_name TEXT NOT NULL,
    value DECIMAL(12, 2) NOT NULL,
    owner_id INTEGER NOT NULL,
    account_name TEXT NOT NULL,
    stage TEXT NOT NULL CHECK(stage IN ('Prospecting', 'Qualification', 'Proposal', 'Negotiation', 'Closed')),
    probability INTEGER NOT NULL CHECK(probability >= 0 AND probability <= 100),
    close_date DATE NOT NULL,
    region TEXT NOT NULL,
    product_line TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    close_date_changes INTEGER DEFAULT 0,
    engagement_score INTEGER DEFAULT 50,
    FOREIGN KEY (owner_id) REFERENCES users(id)
);

CREATE INDEX idx_deals_owner ON deals(owner_id);
CREATE INDEX idx_deals_stage ON deals(stage);
CREATE INDEX idx_deals_close_date ON deals(close_date);
CREATE INDEX idx_deals_region ON deals(region);
```

#### Activities Table

```sql
CREATE TABLE activities (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    deal_id INTEGER NOT NULL,
    activity_type TEXT NOT NULL CHECK(activity_type IN ('call', 'email', 'meeting')),
    activity_date TIMESTAMP NOT NULL,
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (deal_id) REFERENCES deals(id) ON DELETE CASCADE
);

CREATE INDEX idx_activities_deal ON activities(deal_id);
CREATE INDEX idx_activities_date ON activities(activity_date);
```

#### Sessions Table (In-Memory)

```python
# Stored as Python dict in memory, not persisted to SQLite
sessions = {
    "token_uuid": {
        "user_id": int,
        "created_at": datetime,
        "expires_at": datetime
    }
}
```

### SQLAlchemy Models

**User Model**
```python
class User(Base):
    __tablename__ = "users"
    
    id: Mapped[int] = mapped_column(primary_key=True)
    username: Mapped[str] = mapped_column(unique=True)
    password_hash: Mapped[str]
    role: Mapped[str]  # 'sales_rep', 'sales_manager', 'admin'
    region: Mapped[Optional[str]]
    quota: Mapped[Optional[Decimal]]
    created_at: Mapped[datetime] = mapped_column(default=datetime.utcnow)
    
    deals: Mapped[List["Deal"]] = relationship(back_populates="owner")
```

**Deal Model**
```python
class Deal(Base):
    __tablename__ = "deals"
    
    id: Mapped[int] = mapped_column(primary_key=True)
    deal_name: Mapped[str]
    value: Mapped[Decimal]
    owner_id: Mapped[int] = mapped_column(ForeignKey("users.id"))
    account_name: Mapped[str]
    stage: Mapped[str]  # 'Prospecting', 'Qualification', 'Proposal', 'Negotiation', 'Closed'
    probability: Mapped[int]
    close_date: Mapped[date]
    region: Mapped[str]
    product_line: Mapped[str]
    created_at: Mapped[datetime] = mapped_column(default=datetime.utcnow)
    updated_at: Mapped[datetime] = mapped_column(default=datetime.utcnow, onupdate=datetime.utcnow)
    close_date_changes: Mapped[int] = mapped_column(default=0)
    engagement_score: Mapped[int] = mapped_column(default=50)
    
    owner: Mapped["User"] = relationship(back_populates="deals")
    activities: Mapped[List["Activity"]] = relationship(back_populates="deal", cascade="all, delete-orphan")
```

**Activity Model**
```python
class Activity(Base):
    __tablename__ = "activities"
    
    id: Mapped[int] = mapped_column(primary_key=True)
    deal_id: Mapped[int] = mapped_column(ForeignKey("deals.id"))
    activity_type: Mapped[str]  # 'call', 'email', 'meeting'
    activity_date: Mapped[datetime]
    notes: Mapped[Optional[str]]
    created_at: Mapped[datetime] = mapped_column(default=datetime.utcnow)
    
    deal: Mapped["Deal"] = relationship(back_populates="activities")
```

### TypeScript Interfaces (Frontend)

**Deal Interface**
```typescript
interface Deal {
  id: number;
  dealName: string;
  value: number;
  ownerId: number;
  ownerName: string;
  accountName: string;
  stage: 'Prospecting' | 'Qualification' | 'Proposal' | 'Negotiation' | 'Closed';
  probability: number;
  closeDate: string;  // ISO date string
  region: string;
  productLine: string;
  createdAt: string;
  updatedAt: string;
  closeDateChanges: number;
  engagementScore: number;
  lastActivityDate?: string;
  isStale: boolean;
  isAtRisk: boolean;
  riskFactors?: string[];
}
```

**PipelineMetrics Interface**
```typescript
interface PipelineMetrics {
  totalValue: number;
  weightedPipeline: number;
  coverageRatio: number;
  conversionRates: {
    prospectingToQualification: number;
    qualificationToProposal: number;
    proposalToNegotiation: number;
    negotiationToClosed: number;
  };
  avgDaysPerStage: {
    Prospecting: number;
    Qualification: number;
    Proposal: number;
    Negotiation: number;
  };
  staleCount: number;
}
```

**ForecastMetrics Interface**
```typescript
interface ForecastMetrics {
  bestCase: number;
  commit: number;
  mostLikely: number;
  quota: number;
  trendData: Array<{
    date: string;
    value: number;
  }>;
}
```

**RepMetrics Interface**
```typescript
interface RepMetrics {
  repId: number;
  repName: string;
  totalPipelineValue: number;
  quotaAttainment: number;
  dealsClosedThisQuarter: number;
  callsLogged: number;
  emailsSent: number;
  meetingsHeld: number;
  needsCoaching: boolean;
}
```

### Data Validation Rules

**Deal Validation**
- `deal_name`: Required, 1-200 characters
- `value`: Required, positive decimal, max 12 digits with 2 decimal places
- `owner_id`: Required, must reference existing user
- `account_name`: Required, 1-200 characters
- `stage`: Required, must be one of five valid stages
- `probability`: Required, integer 0-100
- `close_date`: Required, valid date, cannot be in the past
- `region`: Required, 1-50 characters
- `product_line`: Required, 1-100 characters

**CSV Import Validation**
- File must be valid CSV format
- Required columns: deal_name, value, owner, account, stage, probability, close_date, region, product_line
- Owner must match existing username
- All deal validation rules apply to each row
- Invalid rows are reported with row number and field name

**User Validation**
- `username`: Required, unique, 3-50 characters, alphanumeric
- `password`: Required, minimum 8 characters (hashed before storage)
- `role`: Required, must be 'sales_rep', 'sales_manager', or 'admin'
- `region`: Required for sales_rep and sales_manager roles
- `quota`: Required for sales_rep role, positive decimal


## Correctness Properties

A property is a characteristic or behavior that should hold true across all valid executions of a system—essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.

### Property 1: Deal Grouping by Stage

*For any* set of deals, when grouped by pipeline stage, all deals in the "Prospecting" group must have stage="Prospecting", all deals in the "Qualification" group must have stage="Qualification", and so on for all five stages.

**Validates: Requirements 1.1**

### Property 2: Deal Rendering Completeness

*For any* deal, the rendered output (JSON or UI data structure) must include the deal value, owner name, account name, expected close date, and probability score.

**Validates: Requirements 1.2**

### Property 3: Filter Correctness

*For any* set of deals and any filter criteria (sales rep, region, product line, or date range), all returned deals must match the filter criteria, and applying multiple filters simultaneously must return only deals matching all criteria (AND logic).

**Validates: Requirements 1.3, 1.4, 1.5, 1.6, 1.7**

### Property 4: Total Pipeline Value Calculation

*For any* set of active deals, the total pipeline value must equal the sum of all deal values.

**Validates: Requirements 2.1**

### Property 5: Weighted Pipeline Calculation

*For any* set of deals, the weighted pipeline must equal the sum of (deal.value × deal.probability / 100) for all deals.

**Validates: Requirements 2.2**

### Property 6: Coverage Ratio Calculation

*For any* pipeline value and quota, the coverage ratio must equal total_pipeline_value / quota.

**Validates: Requirements 2.3**

### Property 7: Stage Conversion Rate Calculation

*For any* set of deals, the conversion rate from stage A to stage B must equal (deals_in_stage_B / deals_that_were_in_stage_A) × 100, calculated for each consecutive stage pair.

**Validates: Requirements 2.4**

### Property 8: Average Days Per Stage Calculation

*For any* set of deals with stage transition timestamps, the average days in a stage must equal the sum of (days spent in stage) divided by (number of deals that entered that stage).

**Validates: Requirements 2.5**

### Property 9: Stale Deal Identification

*For any* deal, it must be flagged as stale if and only if the most recent activity date is 14 or more days before the current date, or if there are no activities.

**Validates: Requirements 3.1**

### Property 10: Forecast Scenario Calculations

*For any* set of deals with close dates in the next 90 days:
- Best Case must equal the sum of all deal values where probability ≥ 70%
- Commit must equal the sum of all deal values where probability ≥ 90%
- Most Likely must equal the weighted pipeline (value × probability) for all deals

**Validates: Requirements 4.1, 4.2**

### Property 11: Forecast Trend Data Accuracy

*For any* historical dataset of pipeline snapshots, the trend data must accurately reflect the weighted pipeline value at each historical date over the past 30 days.

**Validates: Requirements 4.4**

### Property 12: At-Risk Deal Identification

*For any* deal, it must be flagged as at-risk if and only if it meets at least one of these conditions:
- No activity in 14 or more days
- Close date has been pushed back 2 or more times (close_date_changes ≥ 2)
- Engagement score has declined by 20% or more from initial value

**Validates: Requirements 5.1**

### Property 13: Risk Factors Inclusion

*For any* at-risk deal, the data structure must include a list of specific risk factors that caused the at-risk flag (e.g., "No activity in 14+ days", "Close date pushed back 2 times").

**Validates: Requirements 5.2**

### Property 14: Deal Velocity Calculation

*For any* set of closed deals, the deal velocity must equal the average of (close_date - created_date) in days for all closed deals.

**Validates: Requirements 5.3**

### Property 15: Win/Loss Analysis Grouping

*For any* set of closed deals, the win/loss analysis must correctly group deals by competitor, deal size range, and sales rep, and calculate win rate as (won_deals / total_deals) × 100 for each group.

**Validates: Requirements 5.4**

### Property 16: Rep Pipeline Value Calculation

*For any* sales rep, their total pipeline value must equal the sum of all deal values where owner_id equals the rep's id.

**Validates: Requirements 6.1**

### Property 17: Rep Quota Attainment Calculation

*For any* sales rep with an assigned quota, their quota attainment must equal (sum of closed won deal values / quota) × 100.

**Validates: Requirements 6.1**

### Property 18: Rep Activity Metrics Calculation

*For any* sales rep, their activity metrics must equal:
- Calls logged: count of activities where activity_type='call' and deal.owner_id=rep.id
- Emails sent: count of activities where activity_type='email' and deal.owner_id=rep.id
- Meetings held: count of activities where activity_type='meeting' and deal.owner_id=rep.id

**Validates: Requirements 6.2**

### Property 19: Coaching Flag Logic

*For any* sales rep, the coaching flag must be true if and only if their quota attainment is below 70%.

**Validates: Requirements 6.3**

### Property 20: Leaderboard Sorting

*For any* list of sales reps with quota attainment values, when sorted by default, each rep's quota attainment must be greater than or equal to the next rep's quota attainment (descending order).

**Validates: Requirements 6.4**

### Property 21: Sales Rep Access Control

*For any* sales rep user, all API responses must return only deals where owner_id equals the rep's user id.

**Validates: Requirements 7.1**

### Property 22: Sales Manager Access Control

*For any* sales manager user, all API responses must return only deals where the owner's region equals the manager's assigned region.

**Validates: Requirements 7.2**

### Property 23: Admin Access Control

*For any* admin user, all API responses must return deals from all regions without filtering.

**Validates: Requirements 7.3**

### Property 24: Unauthorized Access Error

*For any* API request where the user attempts to access a deal they don't have permission to view (based on RBAC rules), the backend must return an error response (401 or 403 status code).

**Validates: Requirements 7.5**

### Property 25: Invalid Credentials Error

*For any* login attempt with credentials that don't match any user record, the backend must return an error response.

**Validates: Requirements 8.3**

### Property 26: Pagination Correctness

*For any* list of deals exceeding 50 items, when paginated with page size N, page P must contain items from index (P-1)×N to P×N-1, and the total number of pages must equal ceil(total_items / N).

**Validates: Requirements 9.3**

### Property 27: Seeded Deal Value Range

*For any* deal created by the seeding script, the deal value must be between $10,000 and $500,000 inclusive.

**Validates: Requirements 11.3**

### Property 28: Seeded Deals Have Activities

*For any* deal created by the seeding script, there must exist at least one activity associated with that deal.

**Validates: Requirements 11.4**

### Property 29: Seeded Stage Distribution

*For any* execution of the seeding script, deals must be distributed across all five pipeline stages, with at least one deal in each stage.

**Validates: Requirements 11.5**

### Property 30: CSV Parsing Correctness

*For any* valid CSV row with all required columns (deal_name, value, owner, account, stage, probability, close_date, region, product_line), parsing must produce a Deal object with all fields correctly populated and typed.

**Validates: Requirements 12.2, 15.1**

### Property 31: CSV Validation Error Reporting

*For any* invalid CSV row (missing required field, invalid data type, or out-of-range value), the parser must return an error message that includes the row number and the specific field that failed validation.

**Validates: Requirements 12.3, 12.4, 15.5**

### Property 32: Import Count Accuracy

*For any* successful CSV import, the reported number of imported deals must equal the number of valid rows in the CSV file.

**Validates: Requirements 12.6**

### Property 33: Chart Data - Deal Count by Stage

*For any* set of deals, the bar chart data must show the correct count of deals in each of the five pipeline stages.

**Validates: Requirements 14.1**

### Property 34: Chart Data - Forecast Trends

*For any* historical forecast data, the line chart data must accurately represent the forecast values at each date point over the past 30 days.

**Validates: Requirements 14.2**

### Property 35: Chart Data - Conversion Funnel

*For any* set of deals, the funnel chart data must show the correct conversion rates between consecutive pipeline stages.

**Validates: Requirements 14.3**

### Property 36: Chart Data - Rep Performance

*For any* set of sales reps, the horizontal bar chart data must accurately represent each rep's quota attainment percentage.

**Validates: Requirements 14.4**

### Property 37: Deal Data Round-Trip

*For any* valid Deal object, converting it to CSV format, then parsing the CSV, then formatting to JSON, then parsing back to a Deal object must produce an equivalent Deal object with all field values preserved.

**Validates: Requirements 15.4**

### Property 38: Deal Field Validation

*For any* Deal object creation attempt, the system must validate that:
- Numeric fields (value, probability) contain valid numbers
- Date fields (close_date) contain valid dates
- Probability is between 0 and 100
- Value is positive
If validation fails, an error must be returned.

**Validates: Requirements 15.2**

### Property 39: Deal JSON Formatting

*For any* Deal object, the JSON formatter must produce a valid JSON object containing all required fields: id, dealName, value, ownerId, ownerName, accountName, stage, probability, closeDate, region, productLine.

**Validates: Requirements 15.3**

### Property 40: Referential Integrity - Cascade Delete

*For any* deal with associated activities, when the deal is deleted from the database, all associated activities must also be deleted (cascade delete via foreign key constraint).

**Validates: Requirements 17.5**


## Error Handling

### Error Categories

**Authentication Errors**
- Invalid credentials (401 Unauthorized)
- Missing or expired session token (401 Unauthorized)
- Insufficient permissions for resource (403 Forbidden)

**Validation Errors**
- Missing required fields (400 Bad Request)
- Invalid data types (400 Bad Request)
- Out-of-range values (400 Bad Request)
- Invalid date formats (400 Bad Request)

**Resource Errors**
- Deal not found (404 Not Found)
- User not found (404 Not Found)

**Import Errors**
- Invalid CSV format (400 Bad Request)
- CSV validation failures with row/field details (400 Bad Request)
- Owner username not found (400 Bad Request)

**Database Errors**
- Connection failures (500 Internal Server Error)
- Constraint violations (400 Bad Request)
- Transaction failures (500 Internal Server Error)

### Error Response Format

All API errors follow a consistent JSON structure:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid deal data",
    "details": {
      "field": "probability",
      "value": 150,
      "constraint": "Must be between 0 and 100"
    }
  }
}
```

### Frontend Error Handling

**Network Errors**
- Display toast notification with retry option
- Log error details to console
- Maintain last known good state

**Validation Errors**
- Display inline error messages on form fields
- Highlight invalid fields in red
- Prevent form submission until resolved

**Authentication Errors**
- Redirect to login page
- Clear session token from localStorage
- Display "Session expired" message

**Import Errors**
- Display error dialog with specific row/field details
- Allow user to download error report
- Preserve uploaded file for correction

### Backend Error Handling

**Database Connection Failures**
- Retry connection up to 3 times with exponential backoff
- Return 503 Service Unavailable if all retries fail
- Log error details for debugging

**Validation Failures**
- Collect all validation errors before returning response
- Include field name, invalid value, and constraint in error details
- Return 400 Bad Request with detailed error object

**Unhandled Exceptions**
- Catch all exceptions at middleware level
- Log full stack trace
- Return 500 Internal Server Error with generic message (no sensitive details)
- In development mode, include stack trace in response

### Logging Strategy

**Backend Logging Levels**
- ERROR: Authentication failures, database errors, unhandled exceptions
- WARN: Validation failures, missing optional fields
- INFO: Successful logins, CSV imports, database resets
- DEBUG: SQL queries, session validations (development only)

**Frontend Logging**
- Console errors for all API failures
- Console warnings for validation issues
- No logging in production build (removed by bundler)

## Testing Strategy

### Dual Testing Approach

The application requires both unit tests and property-based tests for comprehensive coverage:

**Unit Tests** focus on:
- Specific examples that demonstrate correct behavior
- Edge cases (empty lists, boundary values, null handling)
- Error conditions and validation failures
- Integration points between components
- UI component rendering with specific props

**Property-Based Tests** focus on:
- Universal properties that hold for all inputs
- Comprehensive input coverage through randomization
- Correctness guarantees across the input space
- Round-trip properties for data transformations

Both testing approaches are complementary and necessary. Unit tests catch concrete bugs with specific inputs, while property tests verify general correctness across many generated inputs.

### Property-Based Testing Configuration

**Library Selection**
- **Python Backend**: Use Hypothesis library for property-based testing
- **TypeScript Frontend**: Use fast-check library for property-based testing

**Test Configuration**
- Each property test must run minimum 100 iterations (due to randomization)
- Each test must include a comment tag referencing the design document property
- Tag format: `# Feature: sales-pipeline-dashboard, Property {number}: {property_text}`
- Each correctness property must be implemented by a single property-based test

**Example Property Test (Python/Hypothesis)**

```python
from hypothesis import given, strategies as st
import hypothesis

@given(st.lists(st.builds(Deal, ...)))
def test_total_pipeline_calculation(deals):
    """
    Feature: sales-pipeline-dashboard, Property 4: Total Pipeline Value Calculation
    For any set of active deals, the total pipeline value must equal the sum of all deal values.
    """
    expected_total = sum(deal.value for deal in deals)
    actual_total = calculate_total_pipeline(deals)
    assert actual_total == expected_total
```

**Example Property Test (TypeScript/fast-check)**

```typescript
import fc from 'fast-check';

test('Property 3: Filter Correctness', () => {
  // Feature: sales-pipeline-dashboard, Property 3: Filter Correctness
  fc.assert(
    fc.property(
      fc.array(dealArbitrary),
      fc.record({ region: fc.string() }),
      (deals, filter) => {
        const filtered = applyFilters(deals, filter);
        return filtered.every(deal => deal.region === filter.region);
      }
    ),
    { numRuns: 100 }
  );
});
```

### Unit Testing Strategy

**Backend Unit Tests (pytest)**

Test Coverage:
- API endpoint handlers (status codes, response format)
- Service layer business logic (metrics calculations, RBAC filtering)
- CSV parser (valid files, invalid files, edge cases)
- Database models (relationships, constraints)
- Authentication (login, logout, session validation)
- Seeding script (correct data generation)

Example Test Structure:
```python
def test_login_with_valid_credentials():
    """Test that valid credentials create a session and return token"""
    response = client.post("/api/auth/login", json={
        "username": "test_rep",
        "password": "password123"
    })
    assert response.status_code == 200
    assert "token" in response.json()
    assert "user" in response.json()

def test_login_with_invalid_credentials():
    """Test that invalid credentials return 401 error"""
    response = client.post("/api/auth/login", json={
        "username": "invalid",
        "password": "wrong"
    })
    assert response.status_code == 401
    assert "error" in response.json()
```

**Frontend Unit Tests (Jest + React Testing Library)**

Test Coverage:
- Component rendering with various props
- User interactions (clicks, form submissions)
- Filter application and state management
- API integration with mocked responses
- Error handling and display
- Responsive layout behavior

Example Test Structure:
```typescript
test('DealCard displays all required fields', () => {
  const deal = {
    dealName: 'Test Deal',
    value: 50000,
    ownerName: 'John Doe',
    accountName: 'Acme Corp',
    closeDate: '2024-12-31',
    probability: 75
  };
  
  render(<DealCard deal={deal} />);
  
  expect(screen.getByText('Test Deal')).toBeInTheDocument();
  expect(screen.getByText('$50,000')).toBeInTheDocument();
  expect(screen.getByText('John Doe')).toBeInTheDocument();
  expect(screen.getByText('Acme Corp')).toBeInTheDocument();
  expect(screen.getByText('75%')).toBeInTheDocument();
});

test('FilterBar emits filter changes', () => {
  const onFilterChange = jest.fn();
  render(<FilterBar onFilterChange={onFilterChange} />);
  
  const regionSelect = screen.getByLabelText('Region');
  fireEvent.change(regionSelect, { target: { value: 'East' } });
  
  expect(onFilterChange).toHaveBeenCalledWith({ region: 'East' });
});
```

### Integration Testing

**API Integration Tests**
- Test complete request/response cycles
- Test RBAC enforcement across all endpoints
- Test database transactions and rollbacks
- Test CSV import end-to-end
- Test session management across multiple requests

**Frontend Integration Tests**
- Test complete user flows (login → view dashboard → apply filters)
- Test data fetching and state updates
- Test error handling with real API responses
- Test navigation between pages

### Test Data Strategy

**Fixtures**
- Create reusable test fixtures for users, deals, activities
- Use factory functions to generate test data with sensible defaults
- Provide fixture variants for different scenarios (stale deals, at-risk deals, etc.)

**Mocking**
- Mock external dependencies (file system, time/date functions)
- Mock API responses in frontend tests
- Use in-memory SQLite database for backend tests (`:memory:`)

**Seeding for Tests**
- Use the same seeding script for test data generation
- Ensure tests are isolated and don't share state
- Reset database between test runs

### Performance Testing

While not part of the correctness properties, performance requirements should be validated:

**Load Testing**
- Test API response times with 100, 500, 1000 deals
- Verify metrics calculations complete within 500ms
- Verify CSV import handles 1000 records within 10 seconds

**Frontend Performance**
- Measure initial page load time
- Measure filter application response time
- Measure chart rendering time

### Test Execution

**Local Development**
```bash
# Backend tests
cd backend
pytest tests/ -v --cov=app

# Frontend tests
cd frontend
npm test -- --coverage

# Property tests only
pytest tests/properties/ -v
npm test -- --testPathPattern=properties
```

**CI/CD Pipeline**
- Run all tests on every commit
- Fail build if any test fails
- Generate coverage reports (target: 80% coverage)
- Run property tests with increased iterations (500) in CI

### Test Organization

**Backend Test Structure**
```
backend/tests/
├── unit/
│   ├── test_auth.py
│   ├── test_deals.py
│   ├── test_metrics.py
│   └── test_csv_parser.py
├── properties/
│   ├── test_filtering_properties.py
│   ├── test_calculation_properties.py
│   ├── test_rbac_properties.py
│   └── test_roundtrip_properties.py
├── integration/
│   ├── test_api_endpoints.py
│   └── test_database.py
└── fixtures/
    ├── users.py
    ├── deals.py
    └── activities.py
```

**Frontend Test Structure**
```
frontend/src/
├── components/
│   ├── DealCard.test.tsx
│   ├── FilterBar.test.tsx
│   ├── MetricsPanel.test.tsx
│   └── ...
├── properties/
│   ├── filtering.properties.test.ts
│   ├── calculations.properties.test.ts
│   └── ...
├── integration/
│   ├── dashboard.integration.test.tsx
│   └── auth.integration.test.tsx
└── test-utils/
    ├── fixtures.ts
    ├── mocks.ts
    └── render-helpers.ts
```

