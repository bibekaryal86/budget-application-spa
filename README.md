# Personal Expenses Tracking System

## Overview

A modern, responsive single-page application built with React and TypeScript for managing personal budget and expense
tracking. A React-based user interface for tracking budgets, expenses, and financial data

This is the frontend for Budget Application [https://github.com/bibekaryal86/budget-application]

## Features

### Core Functionality

- Transactions: Manage financial transactions. These can be incomes, expenses and investments
- Accounts: Manage bank accounts. Currently only Savings, Checkings and Credit Card accounts are supported
- Budgets: Manage Monthly budgets
- Insights: View transactions by categories, accounts and cash flows, and view aggregate data for months/years

### User Experience

- Responsive design for desktop and mobile
- Dark/Light theme support with persistence
- Real-time form validation
- Comprehensive error handling
- Loading states and progress indicators
- Intuitive navigation and search functionality

### Tech Stack

#### Backend BFF

- This is a Java Budget Application [https://github.com/bibekaryal86/budget-application]

#### Frontend Framework

- React with TypeScript for type-safe development
- Vite for fast development and optimized builds
- React Router v6 for client-side navigation

#### UI Components & Styling

- Material-UI (MUI) v5 for beautiful, accessible components
- Emotion for CSS-in-JS styling
- Responsive Grid System for flexible layouts

#### State Management

- **Zustand** for lightweight, predictable client-side state
  - Used for UI-driven state such as modals, authentication session, alerts, and theme
  - Selector-based subscriptions for minimal re-renders
  - Session Storage persistence for selected stores
- **TanStack Query (React Query)** for server-state management
  - Declarative data fetching and caching
  - Automatic background refetching to keep data fresh
  - Mutation handling for create/update/delete/restore operations
  - Cache invalidation and optimistic updates for responsive UX
- Integrated Devtools for debugging queries and mutations

#### Code Quality & Development

- ESLint for code linting and quality checks
- Prettier for consistent code formatting
- TypeScript for type safety and better developer experience

### Development Tools

- Hot Module Replacement (HMR) for fast development cycles
- Environment Configuration for different deployment stages
- Build Optimization for production deployments

## Data Flow

The application separates UI state and server state to keep the architecture predictable, scalable, and easy to maintain.

#### User Interaction (UI Layer)

- Users interact with forms, tables, dialogs, and navigation components.
- UI components trigger actions such as opening modals, submitting forms, or selecting entities.

These interactions update Zustand stores for local UI state (e.g., modal visibility, selected permission, theme, alerts).

#### Client-Side State (Zustand)

Zustand manages all ephemeral UI state that does not come from the backend:

- Modal open/close state
- Selected entities
- Authentication session
- Alerts and notifications
- Theme preference

Zustand stores act as the “UI event layer,” coordinating what the user sees and what actions are available.

#### Server-Side State (TanStack Query)

TanStack Query handles all remote data from the Auth Service API:

- Fetching lists of entities
- Fetching single entities
- Mutations for create/update/delete/restore
- Automatic caching and background refetching
- Cache invalidation after mutations

This ensures the UI always reflects the latest backend state without manual state management.

#### Service Layer (API Calls)

All network requests flow through a dedicated service layer:

- Axios-based API clients pointing to the BFF (`/api/v1/*`, `/api/auth/*`)
- Centralized error extraction and normalization
- Consistent request/response handling
- Shared configuration (base URL, interceptors, headers)

TanStack Query calls these services inside queries and mutations. The BFF then proxies those calls to the appropriate
upstream service.

#### Data Rendering (UI Components)

Once data is fetched or mutated:

- TanStack Query provides cached results to components
- Zustand controls UI behavior (modals, alerts, selections)
- Components render the final state to the user

This creates a clean separation:

- Zustand = UI state
- TanStack Query = server state
- Service Layer = API communication
- Components = presentation

## Local Development

### Prerequisites

- Node.js 24+ (frontend), Node.js 24+ (BFF)
- npm package manager

### Frontend Setup

**Environment Setup**

- Create a `.env` file in the backend and frontend directories
  - `.env.example` is provided for required variables

**Start development server**

```bash
npm run dev
```

This will start the frontend and backend servers concurrently.
The frontend will be served at `http://localhost:7101`.

**Run tests**

Unit tests use Vitest and React Testing Library, and live next to the code they cover (`*.test.ts`, `*.test.tsx`).
Shared fixtures and render helpers are in `src/test`.

```bash
npm test                # run once
npm run test:watch      # re-run on change
npm run test:coverage   # run once with a coverage report
```

**Deploy to GCP App Engine**

This should be coordinated with budget-application to deploy in same app-engine container.

Create the jar file from the budget-application app and copy to gcp/backend directory.

1. `npm run build`
2. `npm run gcp:prepare`
3. `gcloud init`
4. `gcloud app deploy gcp/backend/app.yaml`
5. `gcloud app deploy gcp/frontend/app.yaml`
6. `gcloud app deploy gcp/dispatch.yaml`

### Things to do:

- Budget Page
- Home Page
  - Show unbudgeted but with txn
  - Show overbudget items
  - Show under budget items
