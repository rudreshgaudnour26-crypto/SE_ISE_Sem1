# Deliverable 4: SDLC Reengineering Report & Viva Preparation

---

## 1. Problem Statement & Legacy Analysis

The original repository (`26CP360WEBMGMT0034-cab-booking-management-system`) was generated from a generic management-CRUD factory template. Although titled a *Cab Booking Management System*, its backend only exposed generic `records` and `transactions` endpoints inside a single `ApiController.java` class, while the frontend's domain pages (`DomainEntityPage.tsx`) silently caught 404 responses and fell back to hardcoded arrays inside a 2,222-line `project.config.ts` file. Additionally, protected routes lacked authentication enforcement, tokens were unsigned Base64 strings stored in `localStorage`, CORS allowed wildcard origins (`*`), and audit logs hardcoded `"admin@example.com"`.

**Reengineering Scope (ISE Phase 1):**
- **In Scope**: Modular full-stack TypeScript refactoring (`backend/` + `src/`), normalized SQLite schema, `scrypt` + HMAC-SHA256 authentication, User Trip Dashboard (Upcoming/Ongoing/Past), transactional cab booking/reschedule/cancellation, per-trip itinerary checklist, expense/budget tracker, CSV export, and automated integration testing.
- **Explicitly Out of Scope**: Real-time GPS WebSocket vehicle telemetry, third-party payment gateway settlement, and native mobile apps.

---

## 2. Software Engineering Principles Applied

1. **Separation of Concerns & Layered MVC Architecture**:
   - **Routes (`backend/routes/`)**: Pure URL-to-middleware-to-controller wiring.
   - **Controllers (`backend/controllers/`)**: Thin HTTP adapters performing input validation and standardized `{ success, data, meta, error }` responses.
   - **Services (`backend/services/`)**: Pure business rules (ownership enforcement, date validation, atomic seat transactions, 85% cancellation refund policy).
   - **Models (`backend/models/`)**: Parameterized SQLite prepared statements isolated from HTTP concerns.
2. **Single Responsibility Principle (SRP)**: Replaced the monolithic `ApiController` with 7 focused controllers and 7 focused services.
3. **DRY (Don't Repeat Yourself)**: Centralized input validators (`validateMiddleware.ts`), error classes (`AppError` subclasses in `errorMiddleware.ts`), and frontend fetch handling (`apiClient.ts`).
4. **High Cohesion, Low Coupling**: Each domain module (`trips`, `bookings`, `itinerary`, `expenses`) owns its model, service, and controller while communicating through clean DTO interfaces (`backend/models/types.ts`).
5. **Secure-by-Default Design**: Parameterized SQLite queries prevent SQL injection; `scrypt` + `timingSafeEqual` protect passwords; in-memory Bearer tokens prevent XSS token theft; CSV cells sanitize formula prefixes (`=`, `+`, `-`, `@`).

---

## 3. Before vs. After Architecture Comparison

```text
BEFORE (Legacy Template)                     AFTER (Reengineered TripRoute)
────────────────────────                     ──────────────────────────────
frontend/src/project.config.ts (2,222 LOC)   src/types/ + services/ + context/
  └─ DomainEntityPage -> 404 -> static mock    └─ Pages call real /api/* endpoints
  └─ WorkflowPage -> static text cards         └─ Interactive Booking/Reschedule/Cancel

backend/ApiController.java (God Class)       backend/
  ├─ Direct injection of 7 repositories        ├─ config/      (env, sqlite schema, seed)
  ├─ No auth check on endpoints                ├─ middleware/  (requireAuth, validate, error)
  ├─ Base64 unsigned token                     ├─ models/      (parameterized SQL queries)
  └─ Generic ManagedRecord / TransactionItem   ├─ services/    (atomic booking, budget, audit)
                                               ├─ controllers/ (thin HTTP adapters)
                                               └─ routes/      (modular Express routers)
```

---

## 4. Software Requirements Specification (SRS) & Traceability Matrix (ISE Phase 2)

| Req ID | Type | User Story & Acceptance Criteria | Target Module | Test Case ID |
| :--- | :--- | :--- | :--- | :--- |
| **REQ-01** | Non-Functional (Security) | Protected trip/booking endpoints must reject unauthenticated requests with `401 Unauthorized` and cross-user access with `403 Forbidden`. | `authMiddleware.ts`, `tripService.ts` | `FAIL-01`, `FAIL-03` |
| **REQ-02** | Functional | Travelers can register with `scrypt`-hashed passwords and duplicate emails must return `409 Conflict`. | `authService.ts`, `userModel.ts` | `NORM-01`, `EDGE-01` |
| **REQ-03** | Functional | Travelers can create, filter (`upcoming`, `ongoing`, `past`, `cancelled`), search, edit, and delete trips with `endDate >= startDate` validation. | `tripService.ts`, `DashboardPage.tsx` | `FAIL-02`, `NORM-02` |
| **REQ-04** | Functional | Booking a cab slot atomically decrements available seats, logs a `Cab Fare` expense, and rejects over-capacity reservations (`409`). | `bookingService.ts`, `BookingModal.tsx` | `NORM-03`, `EDGE-02` |
| **REQ-05** | Functional | Rescheduling swaps slot inventory atomically; cancelling issues an 85% refund, restores seats, and blocks double-cancellation (`409`). | `bookingService.ts`, `CabBookingsPage.tsx` | `NORM-04`, `EDGE-03` |
| **REQ-06** | Functional | Travelers can manage per-trip itinerary checklists and category-based expenses with live budget variance. | `itineraryService.ts`, `expenseService.ts` | `NORM-02` |
| **REQ-07** | Functional | Travelers can export sanitized CSV trip reports and view real actor-attributed audit logs. | `reportService.ts`, `auditService.ts` | `NORM-05` |

---

## 5. REST API Contract Reference

All protected endpoints require `Authorization: Bearer <token>` and return `{ "success": true, "data": ... }`.

| Method | Endpoint | Purpose | Request Payload / Query | Response |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Register traveler | `{ email, password, displayName, phone?, preferredTier? }` | `201` `{ accessToken, user }` |
| `POST` | `/api/auth/login` | Sign in | `{ email, password }` | `200` `{ accessToken, user }` |
| `POST` | `/api/auth/demo-session` | Start demo workspace | *(empty)* | `200` `{ accessToken, user }` |
| `PATCH` | `/api/auth/profile` | Update profile | `{ displayName, phone, preferredTier }` | `200` `UserDTO` |
| `GET` | `/api/trips` | List user trips | `?status=upcoming\|ongoing\|past&search=...` | `200` `TripDTO[]` |
| `POST` | `/api/trips` | Create trip | `{ title, origin, destination, startDate, endDate, status, budgetLimit, notes }` | `201` `TripDTO` |
| `PATCH` | `/api/trips/:id` | Update trip | Partial trip fields | `200` `TripDTO` |
| `DELETE` | `/api/trips/:id` | Delete trip | — | `200` `{ deleted: true }` |
| `GET` | `/api/cab-slots` | List fleet slots | `?tier=...&search=...` | `200` `CabSlotDTO[]` |
| `POST` | `/api/bookings` | Atomic cab booking | `{ tripId, cabSlotId, pickupLocation, dropoffLocation, pickupTime, seatsReserved }` | `201` `BookingDTO` |
| `PATCH` | `/api/bookings/:id/reschedule` | Reschedule booking | `{ cabSlotId, pickupTime }` | `200` `BookingDTO` |
| `POST` | `/api/bookings/:id/cancel` | Cancel & 85% refund | `{ reason }` | `200` `BookingDTO` |
| `GET/POST` | `/api/trips/:tripId/itinerary` | List / add itinerary item | `{ dayNumber, title, scheduledTime, location, category }` | `200/201` `ItineraryItemDTO` |
| `PATCH/DELETE` | `/api/itinerary/:itemId` | Toggle / delete item | `{ isCompleted }` | `200` `ItineraryItemDTO` |
| `GET/POST` | `/api/trips/:tripId/expenses` | List summary / add expense | `{ title, category, amount, expenseDate }` | `200/201` `ExpenseDTO` |
| `GET` | `/api/reports/summary` | Dashboard KPIs | — | `200` `DashboardSummary` |
| `GET` | `/api/reports/export.csv` | Export trips CSV | — | `200` `text/csv` |
| `GET` | `/api/audit-logs` | Paginated audit trail | `?page=1&limit=10` | `200` `{ data, meta }` |

---

## 6. Test Plan, Execution Report & Bug Log (ISE Phase 5)

Executed via `npm test` (`tsx --test backend/tests/api.test.ts` against isolated SQLite `:memory:`):

| Case ID | Scenario Type | Description | Expected Outcome | Status |
| :--- | :--- | :--- | :--- | :--- |
| `FAIL-01` | Failure | Unauthenticated `GET /api/trips` | `401 Unauthorized` | **PASS** |
| `NORM-01` | Normal | Traveler registration & secret stripping | `201 Created`, no `passwordHash` | **PASS** |
| `EDGE-01` | Edge | Duplicate email registration | `409 Conflict` | **PASS** |
| `FAIL-02` | Failure | Trip with `endDate < startDate` | `400 ValidationError` | **PASS** |
| `NORM-02` | Normal | Create trip + itinerary toggle + expense sum | `201/200`, `totalSpent === 120` | **PASS** |
| `NORM-03` | Normal | Atomic cab slot booking & seat decrement | `201`, fare = `baseFare * seats` | **PASS** |
| `EDGE-02` | Edge | Booking exceeding remaining slot capacity | `409 Conflict` | **PASS** |
| `FAIL-03` | Failure | Cross-user IDOR read/cancel attempt | `403 Forbidden` | **PASS** |
| `NORM-04` | Normal | Reschedule slot & cancel with 85% refund | `200`, refund = `85%` | **PASS** |
| `EDGE-03` | Edge | Double-cancelling an already cancelled booking | `409 Conflict` | **PASS** |
| `NORM-05` | Normal | CSV export & real actor-attributed audit logs | `200`, `actorEmail === alice@example.com` | **PASS** |

**Resolved Bug Log During Reengineering:**
1. *Legacy Bug #1*: `DomainEntityPage` silently masked backend 404s by falling back to `project.config.ts` seed arrays. **Fix**: Replaced generic `/domain/*` calls with real `/api/trips`, `/api/bookings`, and `/api/cab-slots` persistence.
2. *Legacy Bug #2*: `ApiController` hardcoded `admin@example.com` on every audit record. **Fix**: Passed `req.user` from `requireAuth` into `auditService.log(actor, ...)`.
3. *Legacy Bug #3*: Overbooking race condition when concurrent requests reserved the last cab seat. **Fix**: Wrapped seat decrement + booking creation inside SQLite `BEGIN IMMEDIATE` transaction blocks.

---

## 7. Potential Viva Questions & Answers

1. **Q: What was the biggest architectural flaw in the legacy repository?**
   **A:** The legacy backend used a God Controller (`ApiController.java`) directly coupled to 7 repositories without a service layer, while the frontend relied on a 2,222-line `project.config.ts` file and silently fell back to mock arrays whenever `/domain/*` returned 404. We replaced this with a layered `routes → controllers → services → models` architecture backed by real SQLite tables.

2. **Q: How did you remediate the authentication vulnerabilities in the original login flow?**
   **A:** The original app encoded `email:projectName` in Base64, never checked tokens on API routes, and stored credentials in `localStorage`. We implemented `crypto.scryptSync` per-user salted password hashing, HMAC-SHA256 signed Bearer tokens verified with `crypto.timingSafeEqual`, `requireAuth` middleware on all private routes, and strictly in-memory token storage in React state.

3. **Q: How do you prevent one user from viewing or cancelling another user's trip or cab booking (IDOR)?**
   **A:** Every service method (`tripService`, `bookingService`, `itineraryService`, `expenseService`) resolves `req.user` from the verified Bearer token and explicitly asserts `resource.userId === actor.id || actor.role === 'admin'`, throwing `403 Forbidden` otherwise—verified by test case `FAIL-03`.

4. **Q: Why did you wrap cab booking, rescheduling, and cancellation in `BEGIN IMMEDIATE` SQLite transactions?**
   **A:** Booking a cab touches multiple tables (`cab_slots.available_seats`, `bookings`, and `expenses`). Without an atomic transaction, concurrent requests could overbook seats or leave orphaned expense entries if a later step failed. `BEGIN IMMEDIATE` guarantees all-or-nothing consistency.

5. **Q: How does your architecture apply the Single Responsibility Principle (SRP) and Low Coupling?**
   **A:** Controllers only parse HTTP requests and send standardized JSON envelopes; Services enforce business rules and transactions; Models encapsulate parameterized SQLite queries. Because controllers depend on service contracts rather than raw SQL, storage or validation logic can evolve independently.

6. **Q: Why did you choose `node:sqlite` instead of string-interpolated queries or an external cloud DB?**
   **A:** The legacy project targeted SQLite (`factory.json`), and Node 22's native `node:sqlite` provides zero-dependency local setup (`npm run seed` + `npm run dev`) with prepared statements (`?` bindings) that eliminate SQL injection by construction.

7. **Q: How is the CSV export protected against spreadsheet formula injection?**
   **A:** In `reportService.ts`, `escapeCsvCell` checks whether any exported string begins with `=`, `+`, `-`, `@`, `\t`, or `\r` and prefixes it with a single quote (`'`) inside quoted cells so Excel/Sheets cannot execute injected formulas.

8. **Q: How does the User Trip Dashboard keep budget totals synchronized when a cab is booked?**
   **A:** Whenever `bookingService.create()` confirms a cab reservation, it calculates `baseFare * seatsReserved` and inserts a matching `Cab Fare` record into `expenses` within the same transaction. `tripModel` then aggregates `SUM(expenses.amount)` dynamically on read.

9. **Q: Why did you test failure and edge cases (`FAIL-01`, `EDGE-02`, `EDGE-03`) alongside happy paths?**
   **A:** Per ISE Phase 5 Guidelines, happy-path-only testing hides authorization bypasses, date inversion bugs, and capacity races. Our automated `node:test` suite explicitly verifies `401`, `403`, `400`, and `409` boundary responses.

10. **Q: What challenges did you encounter while migrating from the legacy Spring Boot + React factory template to Node + Express + TypeScript?**
    **A:** Mapping the bloated generic `ManagedRecord`/`TransactionItem` schema into cohesive domain entities (`trips`, `cab_slots`, `bookings`, `itinerary_items`, `expenses`) required careful foreign-key design and normalizing legacy status strings (`Pending Review`, `Escalated`) into an explicit trip lifecycle (`upcoming`, `ongoing`, `past`, `cancelled`).
