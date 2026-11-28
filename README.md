# TripRoute — Reengineered Cab & Trip Management System

A clean, modular, full-stack web application reengineered from the legacy `26CP360WEBMGMT0034-cab-booking-management-system` repository in strict alignment with the **ISE Software Engineering & SDLC Guidelines**.

## Key Capabilities

- **User Trip Dashboard**: Filterable overview of **Upcoming**, **Ongoing**, **Past**, and **Cancelled** trips with live search, budget utilization bars, and checklist progress.
- **Transactional Cab Booking Workflows**: Reserve seats from live fleet slots (`Executive Sedan`, `Airport Shuttle`, `SUV Cruiser`, `Compact Hatch`), reschedule slots/pickup times, or cancel bookings with an automated 85% refund calculation and atomic seat inventory release.
- **Trip Itinerary & Travel Checklist**: Per-trip day-by-day schedule and interactive checklist with live completion tracking.
- **Trip Expense & Budget Tracker**: Log trip expenses across categories (`Cab Fare`, `Lodging`, `Meals`, `Tolls & Parking`, `Misc`) with automatic cab fare entries on booking and live remaining-balance alerts.
- **Reports & Actor-Attributed Audit Trail**: Download sanitized CSV trip reports and inspect paginated mutation logs tied to the authenticated user.
- **Authentication & Profile Management**: `scrypt`-hashed user registration/login, HMAC-SHA256 Bearer tokens held strictly in React memory, first-run coordinator admin claim, and one-click Demo Traveler workspace access.

---

## Repository Structure

```text
├── server.ts                          # Unified Express + Vite entry point (port 3000)
├── backend/
│   ├── app.ts                         # Express app factory, strict CORS allowlist, error middleware
│   ├── config/
│   │   ├── env.ts                     # Typed environment configuration
│   │   ├── database.ts                # SQLite schema & foreign-key connection manager
│   │   └── seed.ts                    # Idempotent CLI & startup database seeder
│   ├── middleware/
│   │   ├── authMiddleware.ts          # Bearer token verification & RBAC guards
│   │   ├── validateMiddleware.ts      # Reusable input schema validators
│   │   └── errorMiddleware.ts         # AppError hierarchy & standardized JSON error handler
│   ├── models/                        # Parameterized SQLite Data Access Layer
│   │   ├── types.ts
│   │   ├── userModel.ts
│   │   ├── cabSlotModel.ts
│   │   ├── tripModel.ts
│   │   ├── bookingModel.ts
│   │   ├── itineraryModel.ts
│   │   ├── expenseModel.ts
│   │   └── auditLogModel.ts
│   ├── services/                        # Business Logic & Transactional Workflows
│   │   ├── authService.ts
│   │   ├── tripService.ts
│   │   ├── bookingService.ts
│   │   ├── itineraryService.ts
│   │   ├── expenseService.ts
│   │   ├── reportService.ts
│   │   └── auditService.ts
│   ├── controllers/                     # Thin HTTP Request/Response Adapters
│   ├── routes/                          # Modular Express Routers mounted under /api
│   └── tests/
│       └── api.test.ts                # Automated integration tests (normal, edge, failure cases)
├── src/                               # React + TypeScript + Tailwind v4 Frontend SPA
│   ├── context/AuthContext.tsx        # In-memory session state
│   ├── services/apiClient.ts          # Centralized fetch wrapper
│   ├── types/index.ts                 # Frontend DTO types
│   ├── components/                    # Reusable UI shells, modals, and skeletons
│   └── pages/                         # Auth, Dashboard, Trip Detail, Cab Bookings, Reports, Profile
└── docs/
    ├── AUDIT_AND_REENGINEERING_PLAN.md
    └── REENGINEERING_REPORT_AND_VIVA.md
```

---

## Local Setup & Execution Guide

### 1. Prerequisites
- **Node.js `v22.5+`** (required for built-in `node:sqlite` support; tested on `v22.23.5`)
- **npm `v10+`**

### 2. Environment Variables
Copy `.env.example` to `.env` (optional for local development; sensible defaults are built in):

```bash
cp .env.example .env
```

Available variables in `.env.example`:
- `PORT=3000` — HTTP port for both Express API and Vite frontend
- `DATABASE_PATH=./data/triproute.db` — Local SQLite file location
- `ALLOWED_ORIGIN=http://localhost:3000` — Explicit CORS origin allowlist
- `ADMIN_PASSCODE=` — Optional shared secret for coordinator admin claim (leave blank for first-run UI claim)

### 3. Install Dependencies
```bash
npm install
```

### 4. Seed the Local SQLite Database
The server automatically initializes tables and seeds starter data on first boot, or you can run the standalone seed script explicitly:
```bash
npm run seed
```

### 5. Run Locally (Development & Production)
- **Development mode** (Express API + Vite middleware on `http://localhost:3000`):
  ```bash
  npm run dev
  ```
- **Type-check & Production Build**:
  ```bash
  npm run lint
  npm run build
  NODE_ENV=production npm start
  ```

### 6. Run Automated Test Suite
```bash
npm test
```
Executes all 9 integration tests (`FAIL-01` to `NORM-05`) against an isolated in-memory SQLite database.
