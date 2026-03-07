# Requirements Document

## Introduction

The Sales Pipeline Intelligence Dashboard is a locally-hosted web application that provides sales managers and representatives with real-time visibility into pipeline health, deal progression, revenue forecasting, and team performance metrics. The system operates entirely offline using local data storage with no cloud dependencies.

## Glossary

- **Dashboard**: The Sales Pipeline Intelligence Dashboard web application
- **Deal**: A sales opportunity tracked through the pipeline with associated value, probability, and stage
- **Pipeline_Stage**: One of five stages a deal progresses through: Prospecting, Qualification, Proposal, Negotiation, or Closed
- **Weighted_Pipeline**: The sum of all deal values multiplied by their respective probability scores
- **Coverage_Ratio**: The ratio of total pipeline value to assigned quota
- **Stale_Deal**: A deal with no recorded activity in the last 14 days
- **Deal_Velocity**: The average number of days from deal creation to closure
- **Quota_Attainment**: The percentage of assigned quota achieved by a sales representative
- **Sales_Rep**: A user with the Sales Representative role who can view only their own deals
- **Sales_Manager**: A user with the Sales Manager role who can view all deals for their team
- **Admin**: A user with the Administrator role who can view deals across all regions
- **Activity**: A logged interaction including calls, emails, or meetings associated with a deal
- **Forecast_Scenario**: One of three revenue projection types: Best Case, Commit, or Most Likely
- **Frontend**: The React-based user interface running on localhost:3000
- **Backend**: The FastAPI-based API server running on localhost:8000
- **Database**: The SQLite file-based database storing all application data

## Requirements

### Requirement 1: Display Pipeline Overview

**User Story:** As a Sales Manager, I want to view all active deals organized by pipeline stage, so that I can understand the current state of my team's opportunities.

#### Acceptance Criteria

1. THE Dashboard SHALL display deals organized into five Pipeline_Stages: Prospecting, Qualification, Proposal, Negotiation, and Closed
2. FOR EACH Deal, THE Dashboard SHALL display the deal value, owner name, account name, expected close date, and probability score
3. WHEN a user applies a filter by sales rep, THE Dashboard SHALL display only deals owned by the selected Sales_Rep
4. WHEN a user applies a filter by region, THE Dashboard SHALL display only deals associated with the selected region
5. WHEN a user applies a filter by product line, THE Dashboard SHALL display only deals associated with the selected product line
6. WHEN a user applies a filter by date range, THE Dashboard SHALL display only deals with expected close dates within the selected range
7. THE Dashboard SHALL support applying multiple filters simultaneously

### Requirement 2: Calculate Pipeline Health Metrics

**User Story:** As a Sales Manager, I want to see key pipeline health metrics, so that I can assess whether my team has sufficient coverage to meet quota.

#### Acceptance Criteria

1. THE Dashboard SHALL calculate and display the total pipeline value as the sum of all active deal values
2. THE Dashboard SHALL calculate and display the Weighted_Pipeline as the sum of each deal value multiplied by its probability score
3. THE Dashboard SHALL calculate and display the Coverage_Ratio as total pipeline value divided by assigned quota
4. THE Dashboard SHALL calculate and display conversion rates between consecutive Pipeline_Stages
5. THE Dashboard SHALL calculate and display the average number of days deals spend in each Pipeline_Stage
6. THE Dashboard SHALL update all metrics within 500 milliseconds when filters are applied

### Requirement 3: Identify Stale Deals

**User Story:** As a Sales Manager, I want to see which deals have gone stale, so that I can prompt my team to re-engage with those opportunities.

#### Acceptance Criteria

1. THE Dashboard SHALL identify a Deal as a Stale_Deal when no Activity has been logged for 14 or more days
2. THE Dashboard SHALL display a visual indicator on each Stale_Deal in the pipeline view
3. THE Dashboard SHALL provide a count of total Stale_Deals in the pipeline health metrics section
4. WHEN a user clicks on a Stale_Deal indicator, THE Dashboard SHALL display the last activity date and activity type

### Requirement 4: Generate Revenue Forecasts

**User Story:** As a Sales Manager, I want to see revenue forecasts for the next 90 days, so that I can predict whether my team will meet quota.

#### Acceptance Criteria

1. THE Dashboard SHALL generate a 90-day rolling revenue forecast using Weighted_Pipeline calculations
2. THE Dashboard SHALL display three Forecast_Scenarios: Best Case (sum of all deal values with probability ≥ 70%), Commit (sum of all deal values with probability ≥ 90%), and Most Likely (Weighted_Pipeline for deals closing within 90 days)
3. THE Dashboard SHALL display forecast values alongside assigned quota with a visual comparison
4. THE Dashboard SHALL display a trend line showing forecast progression over the past 30 days
5. THE Dashboard SHALL update forecast calculations within 500 milliseconds when pipeline data changes

### Requirement 5: Surface At-Risk Deals

**User Story:** As a Sales Manager, I want to identify deals at risk of being lost, so that I can intervene before opportunities slip away.

#### Acceptance Criteria

1. THE Dashboard SHALL flag a Deal as at-risk when it meets any of the following conditions: no Activity in 14+ days, close date has been pushed back two or more times, or engagement score has declined by 20% or more
2. THE Dashboard SHALL display at-risk deals in a dedicated section with the specific risk factors listed
3. THE Dashboard SHALL calculate and display Deal_Velocity as the average days from deal creation to closure for all closed deals
4. THE Dashboard SHALL provide win/loss analysis showing win rate percentages grouped by competitor, deal size range, and Sales_Rep

### Requirement 6: Display Team Performance Metrics

**User Story:** As a Sales Manager, I want to see how each team member is performing, so that I can identify top performers and those who need coaching.

#### Acceptance Criteria

1. THE Dashboard SHALL display a leaderboard showing each Sales_Rep's total pipeline value, Quota_Attainment percentage, and number of deals closed in the current quarter
2. THE Dashboard SHALL display Activity metrics for each Sales_Rep including total calls logged, emails sent, and meetings held
3. THE Dashboard SHALL display a coaching flag for any Sales_Rep with Quota_Attainment below 70%
4. THE Dashboard SHALL sort the leaderboard by Quota_Attainment in descending order by default
5. WHEN a user clicks on a Sales_Rep in the leaderboard, THE Dashboard SHALL display detailed metrics for that representative

### Requirement 7: Implement Role-Based Access Control

**User Story:** As a system administrator, I want users to see only the data appropriate for their role, so that sensitive pipeline information is properly restricted.

#### Acceptance Criteria

1. WHEN a Sales_Rep logs in, THE Dashboard SHALL display only deals owned by that Sales_Rep
2. WHEN a Sales_Manager logs in, THE Dashboard SHALL display all deals for their assigned team
3. WHEN an Admin logs in, THE Dashboard SHALL display deals across all regions
4. THE Backend SHALL enforce access control rules for all API endpoints
5. THE Backend SHALL return an error response when a user attempts to access unauthorized data

### Requirement 8: Provide Local Authentication

**User Story:** As a user, I want to log into the dashboard with my credentials, so that I can access my personalized view.

#### Acceptance Criteria

1. THE Dashboard SHALL provide a login form accepting username and password
2. WHEN valid credentials are submitted, THE Backend SHALL create a session and return a session token
3. WHEN invalid credentials are submitted, THE Backend SHALL return an error message within 200 milliseconds
4. THE Backend SHALL validate the session token on all subsequent API requests
5. THE Dashboard SHALL provide a logout function that terminates the session
6. THE Backend SHALL store session data in memory without requiring external services

### Requirement 9: Load and Display Data Efficiently

**User Story:** As a user, I want the dashboard to load quickly, so that I can access pipeline information without delays.

#### Acceptance Criteria

1. THE Dashboard SHALL complete initial page load and render within 2 seconds on localhost
2. THE Backend SHALL respond to API requests within 300 milliseconds for queries returning up to 100 deals
3. THE Frontend SHALL implement pagination for deal lists exceeding 50 items
4. THE Frontend SHALL display a loading indicator while data is being fetched
5. THE Database SHALL use indexes on frequently queried fields including deal owner, stage, and close date

### Requirement 10: Provide Mobile-Responsive Layout

**User Story:** As a user accessing the dashboard from a tablet, I want the interface to adapt to my screen size, so that I can view pipeline data comfortably.

#### Acceptance Criteria

1. THE Dashboard SHALL render a responsive layout that adapts to screen widths from 768px to 1920px
2. WHEN the viewport width is below 1024px, THE Dashboard SHALL stack pipeline stages vertically
3. WHEN the viewport width is below 1024px, THE Dashboard SHALL collapse the navigation menu into a hamburger menu
4. THE Dashboard SHALL maintain readability with font sizes no smaller than 14px on any screen size
5. THE Dashboard SHALL ensure all interactive elements have touch targets of at least 44x44 pixels

### Requirement 11: Seed Database with Mock Data

**User Story:** As a developer setting up the application, I want the database to be pre-populated with realistic data, so that I can immediately explore dashboard features.

#### Acceptance Criteria

1. THE Backend SHALL provide a database seeding script that populates the Database with at least 50 deals
2. THE seeding script SHALL create 8 Sales_Rep users distributed across 3 regions: East, West, and Central
3. THE seeding script SHALL generate deal values randomly between $10,000 and $500,000
4. THE seeding script SHALL create Activity history for each Deal including calls, emails, and meetings
5. THE seeding script SHALL distribute deals across all Pipeline_Stages with realistic probability scores
6. THE seeding script SHALL execute within 5 seconds

### Requirement 12: Import Pipeline Data from CSV

**User Story:** As a Sales Manager, I want to import pipeline data from a CSV file, so that I can load real data from our existing CRM system.

#### Acceptance Criteria

1. THE Dashboard SHALL provide a CSV import interface accepting files with columns: deal_name, value, owner, account, stage, probability, close_date, region, product_line
2. WHEN a valid CSV file is uploaded, THE Backend SHALL parse the file and insert records into the Database
3. WHEN an invalid CSV file is uploaded, THE Backend SHALL return a descriptive error message identifying the validation failure
4. THE Backend SHALL validate that all required fields are present and properly formatted before importing
5. THE Backend SHALL complete import of up to 1000 records within 10 seconds
6. THE Dashboard SHALL display a success message showing the number of deals imported

### Requirement 13: Reset Database to Demo State

**User Story:** As a user demonstrating the application, I want to reset the database to its original seeded state, so that I can show a clean demo environment.

#### Acceptance Criteria

1. THE Dashboard SHALL provide a data reset button accessible to Admin users
2. WHEN the reset button is clicked, THE Dashboard SHALL display a confirmation dialog
3. WHEN the reset is confirmed, THE Backend SHALL delete all existing deals and activities from the Database
4. WHEN the reset is confirmed, THE Backend SHALL re-execute the seeding script to restore demo data
5. THE Backend SHALL complete the reset operation within 10 seconds
6. THE Dashboard SHALL display a success message and refresh the pipeline view after reset completes

### Requirement 14: Visualize Data with Charts

**User Story:** As a Sales Manager, I want to see visual charts and graphs, so that I can quickly understand trends and patterns in the pipeline.

#### Acceptance Criteria

1. THE Dashboard SHALL display a bar chart showing deal count by Pipeline_Stage
2. THE Dashboard SHALL display a line chart showing forecast trends over the past 30 days
3. THE Dashboard SHALL display a funnel chart showing conversion rates between Pipeline_Stages
4. THE Dashboard SHALL display a horizontal bar chart showing Sales_Rep performance in the leaderboard
5. THE Dashboard SHALL render all charts within 1 second of data being loaded
6. THE Dashboard SHALL update charts within 500 milliseconds when filters are applied

### Requirement 15: Parse and Format Pipeline Data

**User Story:** As a developer, I want the system to reliably parse CSV imports and format data for display, so that data integrity is maintained throughout the application.

#### Acceptance Criteria

1. WHEN a CSV file is provided, THE Backend SHALL parse it into Deal objects with all required fields
2. WHEN a Deal object is created, THE Backend SHALL validate that numeric fields contain valid numbers and date fields contain valid dates
3. THE Backend SHALL provide a formatter that converts Deal objects into JSON responses for the Frontend
4. FOR ALL valid Deal objects, parsing a CSV row then formatting to JSON then parsing back SHALL produce an equivalent Deal object (round-trip property)
5. WHEN invalid data is encountered during parsing, THE Backend SHALL return a descriptive error message identifying the specific row and field

### Requirement 16: Provide Local Setup and Deployment

**User Story:** As a developer, I want to easily set up and run the application locally, so that I can start using it without complex configuration.

#### Acceptance Criteria

1. THE application repository SHALL include a docker-compose.yml file that launches both Frontend and Backend services
2. WHEN docker-compose up is executed, THE Frontend SHALL be accessible at http://localhost:3000 within 30 seconds
3. WHEN docker-compose up is executed, THE Backend SHALL be accessible at http://localhost:8000 within 30 seconds
4. THE application repository SHALL include a README.md file with step-by-step setup instructions
5. THE README.md SHALL document all required dependencies and installation commands
6. THE application SHALL store all data in a local SQLite file without requiring external database servers
7. THE application SHALL operate without making any external network calls

### Requirement 17: Store Data Locally

**User Story:** As a user, I want all my pipeline data stored locally on my machine, so that I can work offline and maintain data privacy.

#### Acceptance Criteria

1. THE Backend SHALL use SQLite as the Database engine with a file-based storage location
2. THE Database file SHALL be created automatically on first application startup
3. THE Backend SHALL create database tables for deals, activities, users, and sessions on initialization
4. THE Backend SHALL persist all deal changes to the Database within 100 milliseconds
5. THE Backend SHALL maintain referential integrity between deals and activities using foreign key constraints
6. THE Database SHALL be stored in a configurable location with a default of ./data/pipeline.db

