# Sales Pipeline Intelligence Dashboard - Frontend

React TypeScript frontend for the Sales Pipeline Intelligence Dashboard.

## Technology Stack

- **React 18** - UI library
- **TypeScript 5** - Type-safe JavaScript (strict mode enabled)
- **Vite 4** - Fast build tool and dev server
- **Material UI v5** - Component library for polished UI
- **Recharts** - Charting library for data visualizations
- **TanStack Query (React Query)** - Data fetching and state management
- **Axios** - HTTP client for API requests

## Testing

- **Jest** - Test runner
- **React Testing Library** - Component testing utilities
- **fast-check** - Property-based testing library

## Project Structure

```
frontend/
├── src/
│   ├── components/     # Reusable React components
│   ├── pages/          # Page-level components
│   ├── services/       # API client and data fetching
│   ├── types/          # TypeScript type definitions
│   ├── utils/          # Utility functions
│   ├── App.tsx         # Root application component
│   ├── main.tsx        # Application entry point
│   └── index.css       # Global styles
├── index.html          # HTML template
├── package.json        # Dependencies and scripts
├── tsconfig.json       # TypeScript configuration (strict mode)
├── vite.config.ts      # Vite configuration
└── jest.config.js      # Jest testing configuration
```

## Development

```bash
# Install dependencies
npm install

# Start development server (http://localhost:3000)
npm run dev

# Build for production
npm run build

# Run tests
npm test

# Run linter
npm run lint
```

## Configuration

- **TypeScript**: Strict mode enabled with all strict flags
- **Vite Dev Server**: Runs on port 3000 with API proxy to backend (localhost:8000)
- **Material UI**: Light theme with primary color #1976d2

## Next Steps

This is the initial project setup. The following components will be implemented in subsequent tasks:

1. TypeScript interfaces for data models
2. API client service with authentication
3. Authentication UI (LoginPage)
4. Dashboard page with pipeline view
5. Filter bar component
6. Metrics panel component
7. Forecast section component
8. Team leaderboard component
9. Charts and visualizations
10. CSV import and database reset UI
