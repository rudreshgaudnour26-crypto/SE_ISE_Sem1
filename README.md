# TripRoute — Cab Booking & Trip Management System (Java Spring Boot + React)

A full-stack Cab Booking & Trip Management System combining the reengineered **React + TypeScript + Tailwind CSS v4** frontend with a **Java 17 / Spring Boot 3.3.6** REST backend (`Spring Web`, `Spring Data JPA`, `Hibernate ORM`, `SQLite`, `Maven`) in alignment with the **ISE Software Engineering & SDLC Guidelines**.

## Key Capabilities

- **User Trip Dashboard**: Filterable overview of **Upcoming**, **Ongoing**, **Past**, and **Cancelled** trips with live search, budget utilization bars (INR ₹), and checklist completion progress.
- **Transactional Cab Booking Workflows**: Reserve seats atomically from live fleet slots (`Executive Sedan`, `Airport Shuttle`, `SUV Cruiser`, `Compact Hatch`), reschedule slots/pickup times, or cancel bookings with an automated 85% refund calculation (`paymentStatus = refunded`) and atomic seat inventory release.
- **Trip Itinerary & Travel Checklist**: Per-trip day-by-day schedule and interactive checklist with live completion tracking.
- **Trip Expense & Budget Tracker**: Log trip expenses across categories (`Cab Fare`, `Lodging`, `Meals`, `Tolls & Parking`, `Misc`) with automatic cab fare entries on booking and live remaining-balance alerts.
- **Reports & Actor-Attributed Audit Trail**: Download formula-sanitized CSV trip reports and inspect paginated mutation logs tied to the authenticated user (or workspace-wide for `admin`).
- **Authentication & Profile Management**: `BCrypt` password hashing for new accounts with seamless legacy `scrypt` verification for existing SQLite accounts, HMAC-SHA256 Bearer JWTs held strictly in React memory, first-run coordinator admin claim, one-click Demo Traveler workspace access, and magic-byte validated profile photo uploads (`/uploads/avatars/**`).

---

## Repository Structure

```text
├── backend/
│   ├── pom.xml                                        # Maven project (Spring Boot 3.3.6, Java 17, JPA, SQLite, OpenAPI)
│   └── src/
│       ├── main/
│       │   ├── resources/application.properties       # Server port (8081), SQLite WAL/FK datasource, OpenAPI config
│       │   └── java/com/cabbooking/
│       │       ├── Application.java                   # Spring Boot entry point
│       │       ├── config/                            # AppProperties, WebConfig (CORS + static avatars), DatabaseInitializer, SeedService, OpenApiConfig
│       │       ├── security/                          # AuthInterceptor, @RequireAuth, @RequireRole, JwtService, PasswordHashService
│       │       ├── exception/                         # AppException hierarchy & GlobalExceptionHandler
│       │       ├── dto/                               # ApiEnvelope & typed response DTOs
│       │       ├── validation/                        # Reusable InputValidator guards
│       │       ├── entity/                            # JPA Entities (UserAccount, CabSlot, Trip, Booking, ItineraryItem, Expense, AuditLog)
│       │       ├── repository/                        # Spring Data JPA repositories
│       │       ├── service/                           # Business logic & @Transactional workflows
│       │       └── controller/                        # REST Controllers mounted under /api
│       └── test/
│           └── java/com/cabbooking/
│               └── TripRouteIntegrationTests.java     # Automated JUnit 5 + MockMvc integration test suite
├── data/
│   ├── triproute.db                                   # Preserved SQLite database
│   └── uploads/avatars/                               # Uploaded profile avatars
├── src/                                               # Preserved React + TypeScript + Tailwind v4 SPA
├── vite.config.ts                                     # Vite dev/preview server (port 3000) with /api & /uploads proxy to :8081
├── package.json                                       # Frontend Vite build/dev scripts & Maven wrapper scripts
└── docs/
    ├── AUDIT_AND_REENGINEERING_PLAN.md
    ├── REENGINEERING_REPORT_AND_VIVA.md
    └── BACKEND_MIGRATION_AND_API_MAPPING.md           # Node.js -> Spring Boot API mapping & test verification report
```

---

## Local Setup & Execution Guide

### 1. Prerequisites
- **Java JDK 17+** (`java -version`)
- **Apache Maven 3.8+** (`mvn -version`)
- **Node.js v20+ & npm v10+** (used strictly for the Vite frontend toolchain)

### 2. Environment Variables
Copy `.env.example` to `.env` if you wish to override defaults:

```bash
cp .env.example .env
```

Available variables:
- `BACKEND_PORT=8081` — Spring Boot HTTP server port
- `PORT=3000` — Vite frontend dev/preview server port
- `DATABASE_PATH=./data/triproute.db` — Local SQLite database path
- `ALLOWED_ORIGIN=http://localhost:3000` — Explicit CORS allowlist
- `ADMIN_PASSCODE=` — Optional shared secret for coordinator admin claim (leave blank for first-run UI claim)

### 3. Install Frontend Dependencies
```bash
npm install
```

### 4. Start the Java Spring Boot Backend (Port 8081)
```bash
npm run backend
# or directly with Maven:
mvn -f backend/pom.xml spring-boot:run
```
Or package and execute the standalone JAR:
```bash
mvn -f backend/pom.xml package -DskipTests
java -jar backend/target/triproute-backend-1.0.0.jar
```
Swagger / OpenAPI documentation is available at `http://localhost:8081/api/docs` once running.

### 5. Start the Vite Frontend (Port 3000)
In a second terminal:
```bash
npm run dev
```
Open `http://localhost:3000` in your browser. Vite proxies `/api/**` and `/uploads/**` automatically to the Spring Boot server on `http://127.0.0.1:8081`.

### 6. Build & Run Automated Verification
- **Run Java Spring Boot JUnit 5 integration tests**:
  ```bash
  npm test
  # or: mvn -f backend/pom.xml test
  ```
- **Type-check & production frontend build**:
  ```bash
  npm run lint
  npm run build
  ```
