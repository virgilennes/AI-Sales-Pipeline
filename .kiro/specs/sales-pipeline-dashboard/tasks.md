Login successful! Welcome to the dashboard.# Implementation Plan: Sales Pipeline Intelligence Dashboard

## Overview

This implementation plan breaks down the Sales Pipeline Intelligence Dashboard into discrete, actionable coding tasks. The dashboard is a locally-hosted web application with a React/TypeScript frontend, Python/FastAPI backend, and SQLite database. Tasks are organized to build incrementally, validating functionality early through code and tests.

## Technology Stack

- Frontend: React 18 + TypeScript + Material UI v5 + Recharts
- Backend: Python 3.11+ + FastAPI 0.104+ + SQLAlchemy 2.0+
- Database: SQLite 3.40+
- Testing: pytest + Hypothesis (backend), Jest + fast-check (frontend)

## Tasks

- [x] 1. Set up project structure and development environment
  - Create root directory structure with frontend/ and backend/ folders
  - Create docker-compose.yml for local development
  - Create README.md with setup instructions
  - Set up .gitignore for Python and Node.js
  - _Requirements: 16.1, 16.4, 16.5_

- [ ] 2. Initialize backend project structure
  - [x] 2.1 Create Python project with FastAPI dependencies
    - Initialize backend/ directory with pyproject.toml or requirements.txt
    - Add dependencies: fastapi, uvicorn, sqlalchemy, python-multipart, hypothesis (dev)
    - Create app/ directory with __init__.py
    - Create main.py with basic FastAPI app initialization
    - _Requirements: 16.2, 16.3_

  - [x] 2.2 Set up database configuration and models
    - Create app/database.py with SQLAlchemy engine and session configuration
    - Configure SQLite connection to ./data/pipeline.db
    - Create app/models/ directory with __init__.py
    - Implement User, Deal, and Activity SQLAlchemy models with all fields and relationships
    - Add indexes on frequently queried fields (owner_id, stage, close_date, region)
    - Ensure foreign key constraints and cascade deletes are configured
    - _Requirements: 17.1, 17.2, 17.3, 17.5, 9.5_

  - [ ]* 2.3 Write property test for referential integrity
    - **Property 40: Referential Integrity - Cascade Delete**
    - **Validates: Requirements 17.5**
    - Test that deleting a deal cascades to delete all associated activities

- [ ] 3. Implement authentication and session management
  - [x] 3.1 Create authentication service and session store
    - Create app/services/auth_service.py
    - Implement in-memory session store (Python dict with UUID tokens)
    - Implement validate_credentials() function with password hashing
    - Implement create_session() function returning UUID token
    - Implement validate_session() function checking token validity
    - Implement terminate_session() function
    - _Requirements: 8.1, 8.2, 8.4, 8.5, 8.6_

  - [x] 3.2 Create authentication middleware
    - Create app/middleware/auth.py
    - Implement middleware to validate session token from Authorization header
    - Attach user object to request state for downstream handlers
    - Return 401 for missing or invalid tokens
    - _Requirements: 8.4, 7.4_

  - [x] 3.3 Implement authentication API endpoints
    - Create app/routers/auth.py
    - Implement POST /api/auth/login endpoint
    - Implement POST /api/auth/logout endpoint
    - Return appropriate error responses for invalid credentials
    - _Requirements: 8.1, 8.2, 8.3, 8.5_

  - [ ]* 3.4 Write unit tests for authentication
    - Test valid login returns token and user data
    - Test invalid credentials return 401 error
    - Test logout terminates session
    - Test session validation with valid and invalid tokens
    - _Requirements: 8.1, 8.2, 8.3, 8.5_

- [ ] 4. Implement RBAC (Role-Based Access Control)
  - [x] 4.1 Create RBAC filtering service
    - Create app/services/rbac_service.py
    - Implement apply_rbac_filters() function that modifies SQLAlchemy queries based on user role
    - Sales Rep: filter by owner_id = user.id
    - Sales Manager: filter by owner.region = user.region
    - Admin: no filtering
    - _Requirements: 7.1, 7.2, 7.3, 7.4_

  - [ ]* 4.2 Write property tests for RBAC filtering
    - **Property 21: Sales Rep Access Control**
    - **Validates: Requirements 7.1**
    - **Property 22: Sales Manager Access Control**
    - **Validates: Requirements 7.2**
    - **Property 23: Admin Access Control**
    - **Validates: Requirements 7.3**
    - Test that each role only sees authorized deals

  - [ ]* 4.3 Write property test for unauthorized access
    - **Property 24: Unauthorized Access Error**
    - **Validates: Requirements 7.5**
    - Test that accessing unauthorized deals returns error response

- [ ] 5. Create database seeding script
  - [x] 5.1 Implement seeding service
    - Create app/services/seed_service.py
    - Implement seed_database() function
    - Create 8 sales rep users across 3 regions (East, West, Central)
    - Create 1 sales manager per region and 1 admin user
    - Generate 50+ deals with random values between $10,000 and $500,000
    - Distribute deals across all 5 pipeline stages
    - Generate activity history (calls, emails, meetings) for each deal
    - Ensure some deals are stale (no activity in 14+ days)
    - Ensure some deals have close_date_changes ≥ 2 for at-risk testing
    - _Requirements: 11.1, 11.2, 11.3, 11.4, 11.5_

  - [ ]* 5.2 Write property tests for seeded data
    - **Property 27: Seeded Deal Value Range**
    - **Validates: Requirements 11.3**
    - **Property 28: Seeded Deals Have Activities**
    - **Validates: Requirements 11.4**
    - **Property 29: Seeded Stage Distribution**
    - **Validates: Requirements 11.5**

  - [x] 5.3 Create database initialization script
    - Create app/init_db.py script
    - Create database tables if they don't exist
    - Run seeding script on first initialization
    - Ensure script completes within 5 seconds
    - _Requirements: 11.6, 17.2, 17.3_

- [ ] 6. Checkpoint - Verify database and authentication setup
  - Ensure database is created with correct schema
  - Ensure seeding script populates data successfully
  - Ensure authentication endpoints work correctly
  - Ask the user if questions arise

- [ ] 7. Implement deal data service and API endpoints
  - [x] 7.1 Create deal service with filtering logic
    - Create app/services/deal_service.py
    - Implement get_deals() function with filter parameters (rep_id, region, product_line, date_range)
    - Implement pagination logic (default 50 items per page)
    - Apply RBAC filters using rbac_service
    - Calculate isStale flag (no activity in 14+ days)
    - Calculate isAtRisk flag and riskFactors list
    - Implement get_deal_by_id() function with RBAC enforcement
    - _Requirements: 1.3, 1.4, 1.5, 1.6, 1.7, 3.1, 5.1, 5.2, 7.1, 7.2, 7.3, 9.3_

  - [ ]* 7.2 Write property tests for deal filtering
    - **Property 3: Filter Correctness**
    - **Validates: Requirements 1.3, 1.4, 1.5, 1.6, 1.7**
    - Test that all returned deals match filter criteria
    - Test that multiple filters use AND logic

  - [ ]* 7.3 Write property tests for stale and at-risk identification
    - **Property 9: Stale Deal Identification**
    - **Validates: Requirements 3.1**
    - **Property 12: At-Risk Deal Identification**
    - **Validates: Requirements 5.1**
    - **Property 13: Risk Factors Inclusion**
    - **Validates: Requirements 5.2**

  - [x] 7.4 Create deal API endpoints
    - Create app/routers/deals.py
    - Implement GET /api/deals with query parameters for filters and pagination
    - Implement GET /api/deals/:id
    - Return 404 for deals not found or unauthorized
    - Ensure response time within 300ms for up to 100 deals
    - _Requirements: 1.1, 1.2, 9.2, 9.3_

  - [ ]* 7.5 Write unit tests for deal endpoints
    - Test GET /api/deals returns paginated results
    - Test GET /api/deals applies filters correctly
    - Test GET /api/deals/:id returns deal details
    - Test GET /api/deals/:id returns 404 for unauthorized access
    - _Requirements: 1.1, 1.2, 9.2, 9.3_

- [ ] 8. Implement pipeline metrics service and API
  - [ ] 8.1 Create metrics calculation service
    - Create app/services/metrics_service.py
    - Implement calculate_pipeline_metrics() function
    - Calculate total pipeline value (sum of all deal values)
    - Calculate weighted pipeline (sum of value × probability / 100)
    - Calculate coverage ratio (total value / quota)
    - Calculate conversion rates between consecutive stages
    - Calculate average days per stage
    - Count stale deals
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 3.3_

  - [ ]* 8.2 Write property tests for metrics calculations
    - **Property 4: Total Pipeline Value Calculation**
    - **Validates: Requirements 2.1**
    - **Property 5: Weighted Pipeline Calculation**
    - **Validates: Requirements 2.2**
    - **Property 6: Coverage Ratio Calculation**
    - **Validates: Requirements 2.3**
    - **Property 7: Stage Conversion Rate Calculation**
    - **Validates: Requirements 2.4**
    - **Property 8: Average Days Per Stage Calculation**
    - **Validates: Requirements 2.5**

  - [ ] 8.3 Create pipeline metrics API endpoint
    - Create app/routers/metrics.py
    - Implement GET /api/metrics/pipeline with filter support
    - Apply RBAC filters
    - Ensure response time within 300ms
    - Return all calculated metrics in JSON format
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 3.3_

  - [ ]* 8.4 Write unit tests for pipeline metrics endpoint
    - Test metrics calculation with various deal sets
    - Test metrics update within 500ms when filters applied
    - _Requirements: 2.6_

- [ ] 9. Implement forecast service and API
  - [ ] 9.1 Create forecast calculation service
    - Add calculate_forecast() function to metrics_service.py
    - Filter deals with close dates in next 90 days
    - Calculate Best Case (sum of deals with probability ≥ 70%)
    - Calculate Commit (sum of deals with probability ≥ 90%)
    - Calculate Most Likely (weighted pipeline for 90-day deals)
    - Generate 30-day historical trend data
    - Compare forecast to quota
    - _Requirements: 4.1, 4.2, 4.3, 4.4_

  - [ ]* 9.2 Write property tests for forecast calculations
    - **Property 10: Forecast Scenario Calculations**
    - **Validates: Requirements 4.1, 4.2**
    - **Property 11: Forecast Trend Data Accuracy**
    - **Validates: Requirements 4.4**

  - [ ] 9.3 Create forecast API endpoint
    - Implement GET /api/metrics/forecast in metrics.py
    - Apply RBAC filters
    - Ensure response time within 500ms
    - _Requirements: 4.5_

  - [ ]* 9.4 Write unit tests for forecast endpoint
    - Test forecast calculations with various deal sets
    - Test 90-day filtering
    - Test trend data generation
    - _Requirements: 4.1, 4.2, 4.3, 4.4_

- [ ] 10. Implement at-risk deals and win/loss analysis
  - [ ] 10.1 Create at-risk analysis service
    - Add identify_at_risk_deals() function to metrics_service.py
    - Flag deals with no activity in 14+ days
    - Flag deals with close_date_changes ≥ 2
    - Flag deals with engagement_score decline ≥ 20%
    - Include specific risk factors for each deal
    - Calculate deal velocity (average days from creation to closure for closed deals)
    - Calculate win/loss analysis grouped by competitor, deal size, and rep
    - _Requirements: 5.1, 5.2, 5.3, 5.4_

  - [ ]* 10.2 Write property tests for at-risk analysis
    - **Property 14: Deal Velocity Calculation**
    - **Validates: Requirements 5.3**
    - **Property 15: Win/Loss Analysis Grouping**
    - **Validates: Requirements 5.4**

  - [ ] 10.3 Create at-risk API endpoint
    - Implement GET /api/metrics/at-risk in metrics.py
    - Apply RBAC filters
    - Return at-risk deals with risk factors, velocity, and win/loss data
    - _Requirements: 5.1, 5.2, 5.3, 5.4_

  - [ ]* 10.4 Write unit tests for at-risk endpoint
    - Test at-risk identification with various conditions
    - Test risk factors are correctly listed
    - Test velocity calculation
    - Test win/loss grouping
    - _Requirements: 5.1, 5.2, 5.3, 5.4_

- [ ] 11. Implement team performance metrics
  - [ ] 11.1 Create team metrics service
    - Add calculate_team_metrics() function to metrics_service.py
    - Calculate total pipeline value per rep
    - Calculate quota attainment per rep (closed won deals / quota × 100)
    - Count deals closed this quarter per rep
    - Count activities per rep (calls, emails, meetings)
    - Flag reps with quota attainment < 70% for coaching
    - Sort by quota attainment descending
    - _Requirements: 6.1, 6.2, 6.3, 6.4_

  - [ ]* 11.2 Write property tests for team metrics
    - **Property 16: Rep Pipeline Value Calculation**
    - **Validates: Requirements 6.1**
    - **Property 17: Rep Quota Attainment Calculation**
    - **Validates: Requirements 6.1**
    - **Property 18: Rep Activity Metrics Calculation**
    - **Validates: Requirements 6.2**
    - **Property 19: Coaching Flag Logic**
    - **Validates: Requirements 6.3**
    - **Property 20: Leaderboard Sorting**
    - **Validates: Requirements 6.4**

  - [ ] 11.3 Create team metrics API endpoint
    - Implement GET /api/metrics/team in metrics.py
    - Apply RBAC filters (managers see their region, admins see all)
    - Return leaderboard with all rep metrics
    - Support clicking rep to view detailed metrics
    - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5_

  - [ ]* 11.4 Write unit tests for team metrics endpoint
    - Test leaderboard calculation and sorting
    - Test coaching flags
    - Test activity counting
    - Test RBAC filtering for managers vs admins
    - _Requirements: 6.1, 6.2, 6.3, 6.4_

- [ ] 12. Checkpoint - Verify all backend metrics and APIs
  - Ensure all API endpoints return correct data
  - Ensure RBAC is enforced on all endpoints
  - Ensure response times meet performance requirements
  - Run all backend tests to verify correctness
  - Ask the user if questions arise

- [ ] 13. Implement CSV import functionality
  - [ ] 13.1 Create CSV parser service
    - Create app/services/csv_parser.py
    - Implement parse_csv() function accepting file upload
    - Validate required columns: deal_name, value, owner, account, stage, probability, close_date, region, product_line
    - Validate data types and ranges for each field
    - Validate owner username exists in users table
    - Return validation errors with row number and field name
    - _Requirements: 12.1, 12.3, 12.4, 15.1, 15.2_

  - [ ]* 13.2 Write property tests for CSV parsing
    - **Property 30: CSV Parsing Correctness**
    - **Validates: Requirements 12.2, 15.1**
    - **Property 31: CSV Validation Error Reporting**
    - **Validates: Requirements 12.3, 12.4, 15.5**
    - **Property 37: Deal Data Round-Trip**
    - **Validates: Requirements 15.4**
    - Test parsing valid CSV produces correct Deal objects
    - Test round-trip: CSV → Deal → JSON → Deal preserves data

  - [ ] 13.3 Create CSV import API endpoint
    - Implement POST /api/deals/import in deals.py
    - Accept multipart/form-data with CSV file
    - Parse and validate CSV using csv_parser service
    - Insert valid deals into database
    - Return import count and any validation errors
    - Ensure import of 1000 records completes within 10 seconds
    - _Requirements: 12.1, 12.2, 12.3, 12.4, 12.5, 12.6_

  - [ ]* 13.4 Write unit tests for CSV import
    - Test valid CSV import succeeds
    - Test invalid CSV returns descriptive errors
    - Test import count accuracy
    - Test performance with 1000 records
    - _Requirements: 12.2, 12.3, 12.5, 12.6_

  - [ ]* 13.5 Write property test for import count
    - **Property 32: Import Count Accuracy**
    - **Validates: Requirements 12.6**

- [ ] 14. Implement database reset functionality
  - [ ] 14.1 Add reset functionality to seed service
    - Add reset_database() function to seed_service.py
    - Delete all deals and activities from database
    - Re-run seeding script to restore demo data
    - Ensure reset completes within 10 seconds
    - _Requirements: 13.3, 13.4, 13.5_

  - [ ] 14.2 Create admin reset API endpoint
    - Create app/routers/admin.py
    - Implement POST /api/admin/reset endpoint
    - Require Admin role (return 403 for non-admins)
    - Call reset_database() function
    - Return success message
    - _Requirements: 13.1, 13.2, 13.5, 13.6_

  - [ ]* 14.3 Write unit tests for database reset
    - Test reset deletes all deals and activities
    - Test reset re-seeds database
    - Test reset requires admin role
    - Test reset completes within 10 seconds
    - _Requirements: 13.1, 13.3, 13.4, 13.5_

- [ ] 15. Initialize frontend project structure
  - [x] 15.1 Create React TypeScript project
    - Initialize frontend/ directory with create-react-app or Vite
    - Configure TypeScript with strict mode
    - Add dependencies: react, react-dom, @mui/material, @emotion/react, @emotion/styled, recharts, react-query, axios
    - Add dev dependencies: jest, @testing-library/react, @testing-library/jest-dom, fast-check
    - Create src/ directory structure: components/, pages/, services/, types/, utils/
    - _Requirements: 16.1, 16.2_

  - [ ] 15.2 Create TypeScript interfaces for data models
    - Create src/types/index.ts
    - Define Deal, PipelineMetrics, ForecastMetrics, RepMetrics, User interfaces
    - Match backend JSON response structures
    - _Requirements: 1.2, 2.1, 4.2, 6.1_

  - [ ] 15.3 Set up API client service
    - Create src/services/api.ts
    - Configure axios instance with base URL http://localhost:8000
    - Add request interceptor to include Authorization header with token from localStorage
    - Add response interceptor to handle 401 errors (redirect to login)
    - Create API functions for all endpoints: login, logout, getDeals, getMetrics, etc.
    - _Requirements: 8.4, 9.1_

- [ ] 16. Implement authentication UI
  - [x] 16.1 Create LoginPage component
    - Create src/pages/LoginPage.tsx
    - Render Material UI form with username and password fields
    - Handle form submission and call login API
    - Store session token in localStorage on success
    - Display error message on failure
    - Redirect to dashboard on successful login
    - _Requirements: 8.1, 8.2, 8.3_

  - [ ] 16.2 Create authentication context and routing
    - Create src/contexts/AuthContext.tsx
    - Provide user state and authentication functions (login, logout, checkAuth)
    - Create protected route wrapper component
    - Set up React Router with login and dashboard routes
    - Implement logout function that clears token and redirects to login
    - _Requirements: 8.1, 8.5_

  - [ ]* 16.3 Write unit tests for authentication UI
    - Test LoginPage renders form correctly
    - Test successful login stores token and redirects
    - Test failed login displays error message
    - Test logout clears token
    - _Requirements: 8.1, 8.2, 8.3, 8.5_

- [ ] 17. Implement pipeline view components
  - [ ] 17.1 Create DealCard component
    - Create src/components/DealCard.tsx
    - Display deal name, value (formatted as currency), owner name, account name, close date, probability
    - Show stale indicator icon if isStale is true
    - Show at-risk indicator icon if isAtRisk is true
    - Display tooltip with risk factors on hover
    - Use Material UI Card component
    - _Requirements: 1.2, 3.2, 3.4, 5.2_

  - [ ]* 17.2 Write property test for DealCard rendering
    - **Property 2: Deal Rendering Completeness**
    - **Validates: Requirements 1.2**
    - Test that all required fields are displayed

  - [ ]* 17.3 Write unit tests for DealCard
    - Test DealCard displays all fields correctly
    - Test stale indicator appears when isStale is true
    - Test at-risk indicator appears when isAtRisk is true
    - Test risk factors tooltip
    - _Requirements: 1.2, 3.2, 3.4_

  - [ ] 17.4 Create PipelineView component
    - Create src/components/PipelineView.tsx
    - Render five columns for pipeline stages: Prospecting, Qualification, Proposal, Negotiation, Closed
    - Group deals by stage and render DealCard for each deal
    - Display deal count and total value per stage in column header
    - Implement responsive layout (stack vertically on screens < 1024px)
    - _Requirements: 1.1, 1.2, 10.2_

  - [ ]* 17.5 Write property test for deal grouping
    - **Property 1: Deal Grouping by Stage**
    - **Validates: Requirements 1.1**
    - Test that deals are correctly grouped by stage

  - [ ]* 17.6 Write unit tests for PipelineView
    - Test PipelineView renders five stage columns
    - Test deals are grouped correctly by stage
    - Test deal count and total value displayed per stage
    - Test responsive layout behavior
    - _Requirements: 1.1, 10.2_

- [ ] 18. Implement filter bar component
  - [ ] 18.1 Create FilterBar component
    - Create src/components/FilterBar.tsx
    - Render Material UI Select components for sales rep, region, product line filters
    - Render Material UI DatePicker for date range filter
    - Emit filter change events to parent component
    - Include "Reset Filters" button
    - Support applying multiple filters simultaneously
    - _Requirements: 1.3, 1.4, 1.5, 1.6, 1.7_

  - [ ]* 18.2 Write unit tests for FilterBar
    - Test FilterBar renders all filter controls
    - Test filter changes emit correct events
    - Test reset button clears all filters
    - Test multiple filters can be applied
    - _Requirements: 1.3, 1.4, 1.5, 1.6, 1.7_

- [ ] 19. Implement metrics panel component
  - [ ] 19.1 Create MetricsPanel component
    - Create src/components/MetricsPanel.tsx
    - Display total pipeline value, weighted pipeline, coverage ratio
    - Display conversion rates between stages
    - Display average days per stage
    - Display stale deal count
    - Format currency values and percentages
    - Use Material UI Grid for layout
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 3.3_

  - [ ]* 19.2 Write unit tests for MetricsPanel
    - Test MetricsPanel displays all metrics correctly
    - Test currency and percentage formatting
    - Test metrics update when props change
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5_

- [ ] 20. Implement forecast section component
  - [ ] 20.1 Create ForecastSection component
    - Create src/components/ForecastSection.tsx
    - Display three forecast scenarios: Best Case, Commit, Most Likely
    - Display quota comparison with visual indicator (progress bar or gauge)
    - Render 30-day trend line chart using Recharts LineChart
    - Format currency values
    - _Requirements: 4.1, 4.2, 4.3, 4.4_

  - [ ]* 20.2 Write unit tests for ForecastSection
    - Test ForecastSection displays all three scenarios
    - Test quota comparison visual
    - Test trend chart renders with correct data
    - _Requirements: 4.1, 4.2, 4.3, 4.4_

- [ ] 21. Implement at-risk deals section
  - [ ] 21.1 Create AtRiskDealsSection component
    - Create src/components/AtRiskDealsSection.tsx
    - Display list of at-risk deals with risk factors
    - Display deal velocity metric
    - Display win/loss analysis (grouped by competitor, deal size, rep)
    - Use Material UI Table or List components
    - _Requirements: 5.1, 5.2, 5.3, 5.4_

  - [ ]* 21.2 Write unit tests for AtRiskDealsSection
    - Test at-risk deals are displayed with risk factors
    - Test deal velocity is displayed
    - Test win/loss analysis is displayed
    - _Requirements: 5.1, 5.2, 5.3, 5.4_

- [ ] 22. Implement team leaderboard component
  - [ ] 22.1 Create TeamLeaderboard component
    - Create src/components/TeamLeaderboard.tsx
    - Display sortable table with rep name, pipeline value, quota attainment, deals closed
    - Display activity metrics (calls, emails, meetings)
    - Highlight coaching flag for reps with quota attainment < 70%
    - Sort by quota attainment descending by default
    - Make rows clickable to show rep detail view
    - Use Material UI Table with sorting
    - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5_

  - [ ]* 22.2 Write unit tests for TeamLeaderboard
    - Test leaderboard displays all rep metrics
    - Test default sorting by quota attainment
    - Test coaching flag highlighting
    - Test row click shows detail view
    - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5_

- [ ] 23. Implement charts section with visualizations
  - [ ] 23.1 Create ChartsSection component
    - Create src/components/ChartsSection.tsx
    - Render bar chart for deal count by stage using Recharts BarChart
    - Render line chart for forecast trends using Recharts LineChart
    - Render funnel chart for conversion rates using Recharts FunnelChart
    - Render horizontal bar chart for rep performance using Recharts BarChart
    - Ensure all charts render within 1 second of data loading
    - Use responsive container for all charts
    - _Requirements: 14.1, 14.2, 14.3, 14.4, 14.5_

  - [ ]* 23.2 Write property tests for chart data accuracy
    - **Property 33: Chart Data - Deal Count by Stage**
    - **Validates: Requirements 14.1**
    - **Property 34: Chart Data - Forecast Trends**
    - **Validates: Requirements 14.2**
    - **Property 35: Chart Data - Conversion Funnel**
    - **Validates: Requirements 14.3**
    - **Property 36: Chart Data - Rep Performance**
    - **Validates: Requirements 14.4**

  - [ ]* 23.3 Write unit tests for ChartsSection
    - Test all four charts render correctly
    - Test charts update when data changes
    - Test responsive behavior
    - _Requirements: 14.1, 14.2, 14.3, 14.4_

- [ ] 24. Checkpoint - Verify all frontend components render correctly
  - Ensure all components display data correctly
  - Ensure responsive layout works on different screen sizes
  - Ensure charts render properly
  - Run all frontend tests to verify correctness
  - Ask the user if questions arise

- [ ] 25. Implement CSV import UI
  - [ ] 25.1 Create CSVImportDialog component
    - Create src/components/CSVImportDialog.tsx
    - Render Material UI Dialog with file upload input
    - Handle file selection and upload to POST /api/deals/import
    - Display progress indicator during import
    - Display validation errors with row/field details if import fails
    - Display success message with import count on success
    - _Requirements: 12.1, 12.3, 12.6_

  - [ ]* 25.2 Write unit tests for CSVImportDialog
    - Test file upload triggers API call
    - Test validation errors are displayed
    - Test success message is displayed
    - _Requirements: 12.1, 12.3, 12.6_

- [ ] 26. Implement database reset UI
  - [ ] 26.1 Create DataResetDialog component
    - Create src/components/DataResetDialog.tsx
    - Render Material UI Dialog with confirmation message
    - Show warning about data loss
    - Only accessible to Admin users
    - Call POST /api/admin/reset on confirmation
    - Display success message and refresh dashboard after reset
    - _Requirements: 13.1, 13.2, 13.6_

  - [ ]* 26.2 Write unit tests for DataResetDialog
    - Test confirmation dialog appears
    - Test reset API is called on confirmation
    - Test success message and dashboard refresh
    - Test admin-only access
    - _Requirements: 13.1, 13.2, 13.6_

- [ ] 27. Implement main dashboard page with data fetching
  - [ ] 27.1 Create DashboardPage component
    - Create src/pages/DashboardPage.tsx
    - Set up React Query hooks for data fetching (useQuery for deals, metrics, forecast, team)
    - Manage filter state and pass to child components
    - Fetch deals, pipeline metrics, forecast, at-risk deals, and team metrics
    - Render FilterBar, PipelineView, MetricsPanel, ForecastSection, AtRiskDealsSection, TeamLeaderboard, ChartsSection
    - Display LoadingSpinner while data is fetching
    - Handle errors with error boundary
    - Ensure initial page load completes within 2 seconds
    - _Requirements: 1.1, 1.2, 2.1, 4.1, 5.1, 6.1, 9.1, 14.1_

  - [ ] 27.2 Implement filter application and data refresh
    - When filters change, refetch all data with new filter parameters
    - Ensure metrics update within 500ms when filters applied
    - Ensure charts update within 500ms when filters applied
    - Use React Query's refetch functionality
    - _Requirements: 1.7, 2.6, 14.6_

  - [ ]* 27.3 Write integration tests for DashboardPage
    - Test dashboard loads and displays all sections
    - Test filter application triggers data refetch
    - Test loading states
    - Test error handling
    - _Requirements: 9.1, 2.6, 14.6_

- [ ] 28. Implement responsive layout and mobile support
  - [ ] 28.1 Add responsive styles to all components
    - Use Material UI breakpoints for responsive behavior
    - Stack pipeline stages vertically on screens < 1024px
    - Collapse navigation menu into hamburger menu on screens < 1024px
    - Ensure font sizes are at least 14px on all screen sizes
    - Ensure touch targets are at least 44x44 pixels
    - Test layout on screen widths from 768px to 1920px
    - _Requirements: 10.1, 10.2, 10.3, 10.4, 10.5_

  - [ ]* 28.2 Write unit tests for responsive behavior
    - Test layout changes at different breakpoints
    - Test hamburger menu appears on small screens
    - Test touch target sizes
    - _Requirements: 10.1, 10.2, 10.3, 10.4, 10.5_

- [ ] 29. Implement loading and error states
  - [ ] 29.1 Create LoadingSpinner component
    - Create src/components/LoadingSpinner.tsx
    - Display centered spinner with Material UI CircularProgress
    - Show during data fetching
    - _Requirements: 9.4_

  - [ ] 29.2 Create ErrorBoundary component
    - Create src/components/ErrorBoundary.tsx
    - Catch React errors and display fallback UI
    - Log errors to console
    - Provide "Retry" button to reload
    - _Requirements: Error handling_

  - [ ]* 29.3 Write unit tests for loading and error states
    - Test LoadingSpinner displays during loading
    - Test ErrorBoundary catches errors
    - Test error fallback UI
    - _Requirements: 9.4_

- [ ] 30. Set up Docker Compose for local deployment
  - [ ] 30.1 Create Dockerfile for backend
    - Create backend/Dockerfile
    - Use Python 3.11+ base image
    - Install dependencies from requirements.txt
    - Expose port 8000
    - Set CMD to run uvicorn server
    - _Requirements: 16.1, 16.3_

  - [ ] 30.2 Create Dockerfile for frontend
    - Create frontend/Dockerfile
    - Use Node.js base image
    - Install dependencies and build React app
    - Use nginx to serve static files
    - Expose port 3000
    - _Requirements: 16.1, 16.2_

  - [ ] 30.3 Create docker-compose.yml
    - Create docker-compose.yml in root directory
    - Define backend service with volume mount for ./data
    - Define frontend service
    - Configure networking between services
    - Ensure frontend accessible at http://localhost:3000
    - Ensure backend accessible at http://localhost:8000
    - Ensure services start within 30 seconds
    - _Requirements: 16.1, 16.2, 16.3, 16.6_

  - [ ]* 30.4 Write unit tests for Docker setup
    - Test backend container starts successfully
    - Test frontend container starts successfully
    - Test services are accessible at correct ports
    - _Requirements: 16.2, 16.3_

- [ ] 31. Create comprehensive README documentation
  - [ ] 31.1 Write README.md
    - Create README.md in root directory
    - Document project overview and features
    - Document technology stack
    - Provide step-by-step setup instructions
    - Document how to run with Docker Compose: `docker-compose up`
    - Document how to access frontend (http://localhost:3000) and backend (http://localhost:8000)
    - Document default login credentials for demo users
    - Document CSV import format and requirements
    - Document database reset functionality
    - List all required dependencies
    - Include troubleshooting section
    - _Requirements: 16.4, 16.5_

- [ ] 32. Implement data validation and error handling
  - [ ] 32.1 Add comprehensive validation to backend
    - Validate all deal fields meet requirements (value > 0, probability 0-100, etc.)
    - Validate date formats and ranges
    - Validate user roles and permissions
    - Return descriptive error messages with field details
    - _Requirements: 15.2_

  - [ ]* 32.2 Write property test for deal validation
    - **Property 38: Deal Field Validation**
    - **Validates: Requirements 15.2**
    - Test that invalid deals are rejected with appropriate errors

  - [ ]* 32.3 Write property test for JSON formatting
    - **Property 39: Deal JSON Formatting**
    - **Validates: Requirements 15.3**
    - Test that Deal objects are correctly formatted as JSON

  - [ ] 32.4 Add error handling to frontend
    - Display toast notifications for API errors
    - Display inline validation errors on forms
    - Handle authentication errors with redirect to login
    - Display error dialogs for import failures
    - _Requirements: Error handling_

  - [ ]* 32.5 Write unit tests for error handling
    - Test API error displays toast notification
    - Test validation errors display inline
    - Test authentication errors redirect to login
    - _Requirements: Error handling_

- [ ] 33. Optimize performance and add pagination
  - [ ] 33.1 Implement pagination for deal lists
    - Add pagination controls to PipelineView
    - Fetch deals in pages of 50 items
    - Display page navigation controls
    - _Requirements: 9.3_

  - [ ]* 33.2 Write property test for pagination
    - **Property 26: Pagination Correctness**
    - **Validates: Requirements 9.3**
    - Test that pagination returns correct items per page

  - [ ] 33.3 Add database indexes
    - Verify indexes exist on owner_id, stage, close_date, region
    - Test query performance with indexes
    - _Requirements: 9.5_

  - [ ] 33.4 Optimize metrics calculations
    - Ensure all metrics calculations complete within 300ms for 100 deals
    - Use efficient SQL queries with joins
    - Cache frequently accessed data where appropriate
    - _Requirements: 9.2, 2.6_

  - [ ]* 33.5 Write performance tests
    - Test API response times with 100, 500, 1000 deals
    - Test metrics calculations complete within 500ms
    - Test CSV import handles 1000 records within 10 seconds
    - _Requirements: 9.2, 2.6, 12.5_

- [ ] 34. Final integration and end-to-end testing
  - [ ] 34.1 Run complete end-to-end test scenarios
    - Test complete user flow: login → view dashboard → apply filters → view metrics
    - Test CSV import end-to-end
    - Test database reset end-to-end
    - Test RBAC enforcement across all user roles
    - Test responsive layout on different screen sizes
    - _Requirements: All requirements_

  - [ ] 34.2 Verify all correctness properties
    - Run all property-based tests with increased iterations (500)
    - Verify all 40 correctness properties pass
    - Fix any failing properties
    - _Requirements: All requirements_

  - [ ] 34.3 Verify performance requirements
    - Test initial page load completes within 2 seconds
    - Test API response times meet requirements
    - Test filter application updates within 500ms
    - Test chart rendering within 1 second
    - _Requirements: 9.1, 9.2, 2.6, 14.5, 14.6_

- [ ] 35. Final checkpoint - Complete system verification
  - Ensure all tests pass (unit, property-based, integration)
  - Ensure all features work correctly
  - Ensure performance requirements are met
  - Ensure documentation is complete
  - Ensure Docker Compose setup works correctly
  - Ask the user if questions arise or if ready for deployment

## Notes

- Tasks marked with `*` are optional testing tasks and can be skipped for faster MVP delivery
- Each task references specific requirements for traceability
- Property-based tests validate universal correctness properties from the design document
- Unit tests validate specific examples, edge cases, and integration points
- Checkpoints ensure incremental validation at key milestones
- All code should be production-ready with proper error handling and validation
- The implementation follows a bottom-up approach: database → backend → frontend
- RBAC enforcement is critical and must be tested thoroughly
- Performance requirements must be validated with realistic data volumes
