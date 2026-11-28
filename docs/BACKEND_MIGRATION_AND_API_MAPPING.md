# TripRoute Backend Migration Documentation, API Mapping & Testing Report

## 1. Executive Summary

The **TripRoute Cab Booking & Trip Management System** backend has been migrated from **Node.js / Express** (`server.ts`, `backend/*.ts`) to **Java 17 / Spring Boot 3.3.6** (`Spring Web`, `Spring Data JPA`, `Hibernate ORM`, `SQLite`, `Maven`), while strictly preserving:
- **100% of the existing React + TypeScript + Tailwind CSS v4 frontend** (`src/**` untouched — all UI components, dashboards, modals, booking flows, INR ₹ formatting, avatar uploads, and layouts remain identical).
- **100% of the reengineered business logic, validation rules, RBAC guards, atomic transactions, and API response envelopes** (`{ success, data, meta, error }`).
- **The existing SQLite database (`./data/triproute.db`)** and all existing user accounts, trips, cab slots, bookings, itinerary items, expenses, and audit logs.

---

## 2. Architecture Comparison

| Layer | Previous Node.js Backend | Migrated Java Spring Boot Backend | Reference Repo (`26CP360WEBMGMT0034`) Alignment |
| :--- | :--- | :--- | :--- |
| **Runtime & Build** | Node.js v22 (`tsx`, `express`) | **Java 17 + Maven 3.8 + Spring Boot 3.3.6** | Matches Spring Boot 3.3.6 + Maven stack |
| **Web Layer** | Express Routers + Controllers | `@RestController` (`com.cabbooking.controller.*`) | Modularized per-domain controllers (upgraded from single `ApiController`) |
| **ORM / Data Access** | Raw `node:sqlite` queries (`backend/models/*`) | **Spring Data JPA + Hibernate 6 (`SQLiteDialect`)** | Uses `JpaRepository` + `sqlite-jdbc` + `hibernate-community-dialects` |
| **Database** | `./data/triproute.db` (`WAL`, `foreign_keys = ON`) | `./data/triproute.db` (`maximum-pool-size=1`, `foreign_keys=on&journal_mode=WAL&busy_timeout=5000`, `ddl-auto=none`) | Preserves full SQLite file & existing schema |
| **Authentication** | HMAC-SHA256 JWT + `scryptSync` | `JwtService` (HMAC-SHA256, 12h TTL) + `AuthInterceptor` (`@RequireAuth`, `@RequireRole`) + `PasswordHashService` (**BCrypt** for new users + **BouncyCastle SCrypt** verifier for existing legacy Node hashes) | Upgrades legacy plain/basic auth to Bearer JWT + RBAC + dual hash compatibility |
| **Validation & Errors** | `validateMiddleware.ts` + `errorMiddleware.ts` | `InputValidator` + `AppException` hierarchy + `@RestControllerAdvice GlobalExceptionHandler` | Standardized `{ success: false, error: { code, message } }` JSON envelope |
| **API Docs** | None | **SpringDoc OpenAPI / Swagger UI** (`/api/docs`, `/api/docs-json`) | Matches legacy repo OpenAPI 3 pattern |
| **Frontend Proxy** | Unified Express + Vite middleware on `:3000` | Vite dev/preview on `:3000` proxying `/api/**` and `/uploads/**` to Spring Boot on `:8081` | Clean decoupled full-stack execution |

---

## 3. Complete API Mapping (Node.js → Spring Boot)

### System & Documentation
| HTTP Method & Path | Legacy Node.js Handler | Migrated Spring Boot Controller & Method | Purpose & Access |
| :--- | :--- | :--- | :--- |
| `GET /api/health` | `routes/index.ts` inline handler | `HealthController.health()` | Service health check (`{ status: "ok", service: "triproute-api" }`). Public. |
| `GET /api/docs` / `/api/docs-json` | *(Not present in Node.js)* | `OpenApiConfig` (SpringDoc) | Interactive Swagger UI & OpenAPI 3 JSON schema. Public. |

### Authentication, Profile & Avatar Storage
| HTTP Method & Path | Legacy Node.js Handler | Migrated Spring Boot Controller & Method | Purpose & Access |
| :--- | :--- | :--- | :--- |
| `GET /api/auth/bootstrap-status` | `authController.bootstrapStatus` | `AuthController.bootstrapStatus()` | Reports `adminClaimed` and `requiresEnvPasscode`. Public. |
| `POST /api/auth/register` | `authController.register` | `AuthController.register(...)` | Registers traveler (`role='traveler'`), hashes password with BCrypt, logs `register` audit entry, returns `201` + JWT. Public. |
| `POST /api/auth/login` | `authController.login` | `AuthController.login(...)` | Authenticates via BCrypt or legacy Node `scrypt` hash, logs `login`, returns JWT + sanitized `UserDto`. Public. |
| `POST /api/auth/bootstrap-admin` | `authController.bootstrapAdmin` | `AuthController.bootstrapAdmin(...)` | Claims first admin or validates `ADMIN_PASSCODE`, returns `201` + JWT. Public. |
| `POST /api/auth/demo-session` | `authController.demoSession` | `AuthController.demoSession()` | Issues scoped JWT for seeded `traveler.demo@triproute.local` workspace. Public. |
| `GET /api/auth/me` | `authController.me` | `AuthController.me(...)` | Returns currently authenticated user profile. `@RequireAuth`. |
| `PATCH /api/auth/profile` | `authController.updateProfile` | `AuthController.updateProfile(...)` | Updates `displayName`, `phone`, and `preferredTier`. `@RequireAuth`. |
| `POST /api/auth/avatar` | `authController.uploadAvatar` | `AuthController.uploadAvatar(...)` | Validates Base64 image (`<= 2 MB`), verifies PNG/JPEG/WEBP magic bytes, writes UUID file to `/data/uploads/avatars`, deletes previous avatar. `@RequireAuth`. |
| `DELETE /api/auth/avatar` | `authController.removeAvatar` | `AuthController.removeAvatar(...)` | Removes avatar file and clears `avatarPath`. `@RequireAuth`. |
| `GET /uploads/avatars/{file}` | `express.static` + `nosniff` | `WebConfig.addResourceHandlers` + `avatarSecurityHeaderFilter` | Serves uploaded profile photos with `X-Content-Type-Options: nosniff`. Public static asset. |

### Cab Fleet Slots
| HTTP Method & Path | Legacy Node.js Handler | Migrated Spring Boot Controller & Method | Purpose & Access |
| :--- | :--- | :--- | :--- |
| `GET /api/cab-slots` | `cabSlotController.list` | `CabSlotController.list(tier, search)` | Lists cab slots with optional `tier` & `search` filter sorted by departure window & code. `@RequireAuth`. |
| `POST /api/cab-slots` | `cabSlotController.create` | `CabSlotController.create(...)` | Creates new cab slot (`409` on duplicate `slotCode`), sets `availableSeats = capacity`, returns `201`. `@RequireRole({"admin", "coordinator"})`. |

### Trips & Aggregated Metrics
| HTTP Method & Path | Legacy Node.js Handler | Migrated Spring Boot Controller & Method | Purpose & Access |
| :--- | :--- | :--- | :--- |
| `GET /api/trips` | `tripController.list` | `TripController.list(status, search)` | Lists user trips (all trips for `admin`) enriched with `totalSpent`, `bookingCount`, `checklistDone`, `checklistTotal`. `@RequireAuth`. |
| `GET /api/trips/{id}` | `tripController.getById` | `TripController.getById(id)` | Returns single enriched trip with `403` IDOR ownership check. `@RequireAuth`. |
| `POST /api/trips` | `tripController.create` | `TripController.create(...)` | Creates trip (`TRP-YYYY-XXXX`), enforces `endDate >= startDate`, returns `201`. `@RequireAuth`. |
| `PATCH /api/trips/{id}` | `tripController.update` | `TripController.update(id, ...)` | Partial update with ownership & date-order validation. `@RequireAuth`. |
| `DELETE /api/trips/{id}` | `tripController.remove` | `TripController.remove(id)` | Deletes trip (`ON DELETE CASCADE` clears child bookings, itinerary, expenses) and logs audit. `@RequireAuth`. |

### Itinerary & Travel Checklists
| HTTP Method & Path | Legacy Node.js Handler | Migrated Spring Boot Controller & Method | Purpose & Access |
| :--- | :--- | :--- | :--- |
| `GET /api/trips/{tripId}/itinerary` | `itineraryController.list` | `ItineraryController.list(tripId)` | Lists day-ordered itinerary/checklist items after trip ownership check. `@RequireAuth`. |
| `POST /api/trips/{tripId}/itinerary` | `itineraryController.create` | `ItineraryController.create(tripId, ...)` | Adds day item (`1..60`) and returns `201`. `@RequireAuth`. |
| `PATCH /api/itinerary/{itemId}` | `itineraryController.toggle` | `ItineraryController.toggle(itemId, ...)` | Toggles `isCompleted` boolean state (`INTEGER 0/1` in SQLite). `@RequireAuth`. |
| `DELETE /api/itinerary/{itemId}` | `itineraryController.remove` | `ItineraryController.remove(itemId)` | Removes checklist item with trip ownership guard. `@RequireAuth`. |

### Trip Expenses & Budget Summary
| HTTP Method & Path | Legacy Node.js Handler | Migrated Spring Boot Controller & Method | Purpose & Access |
| :--- | :--- | :--- | :--- |
| `GET /api/trips/{tripId}/expenses` | `expenseController.list` | `ExpenseController.list(tripId)` | Returns expense items plus `{ totalSpent, budgetLimit, remaining, byCategory }`. `@RequireAuth`. |
| `POST /api/trips/{tripId}/expenses` | `expenseController.create` | `ExpenseController.create(tripId, ...)` | Logs expense (`> 0`), defaults `expenseDate` to today if omitted, returns `201`. `@RequireAuth`. |
| `DELETE /api/expenses/{expenseId}` | `expenseController.remove` | `ExpenseController.remove(expenseId)` | Deletes expense after trip ownership check. `@RequireAuth`. |

### Transactional Cab Bookings
| HTTP Method & Path | Legacy Node.js Handler | Migrated Spring Boot Controller & Method | Purpose & Access |
| :--- | :--- | :--- | :--- |
| `GET /api/bookings` | `bookingController.list` | `BookingController.list(tripId, status)` | Lists bookings joined with `tripTitle`, `slotCode`, `vehicleName`, `vehicleTier`, `driverName`. `@RequireAuth`. |
| `POST /api/bookings` | `bookingController.create` | `BookingController.create(...)` | `@Transactional`: validates trip & slot capacity, decrements seats (flips status to `full` when 0), saves booking (`CAB-YYYY-XXXX`), auto-logs `Cab Fare` expense on trip, returns `201`. `@RequireAuth`. |
| `PATCH /api/bookings/{id}/reschedule` | `bookingController.reschedule` | `BookingController.reschedule(id, ...)` | `@Transactional`: atomically restores old slot seats, reserves target slot seats, recalculates `fareAmount`, sets `bookingStatus = 'rescheduled'`. `@RequireAuth`. |
| `POST /api/bookings/{id}/cancel` | `bookingController.cancel` | `BookingController.cancel(id, ...)` | `@Transactional`: blocks double-cancel (`409`) & completed (`400`), restores seats, computes 85% refund, sets `paymentStatus = 'refunded'`, `bookingStatus = 'cancelled'`. `@RequireAuth`. |

### Reports & Audit Trail
| HTTP Method & Path | Legacy Node.js Handler | Migrated Spring Boot Controller & Method | Purpose & Access |
| :--- | :--- | :--- | :--- |
| `GET /api/reports/summary` | `reportController.summary` | `ReportController.summary()` | Computes dashboard aggregates (`tripsCount`, `upcomingTrips`, `ongoingTrips`, `pastTrips`, `activeBookings`, `availableCabSlots`, `totalBudget`, `totalSpent`). `@RequireAuth`. |
| `GET /api/reports/export.csv` | `reportController.exportCsv` | `ReportController.exportCsv()` | Exports trips CSV (`text/csv; charset=utf-8`) with formula-injection neutralization (`^[=+\-@\t\r]`). `@RequireAuth`. |
| `GET /api/audit-logs` | `reportController.auditLogs` | `ReportController.auditLogs(page, limit)` | Paginated actor-scoped audit logs (`admin` views all, travelers view own), `meta: { page, limit, total, totalPages }`. `@RequireAuth`. |

---

## 4. Database Schema & Existing Data Preservation

The Spring Boot backend targets `./data/triproute.db` directly with `spring.jpa.hibernate.ddl-auto=none` so existing SQLite `CHECK` constraints, `INTEGER` booleans (`is_demo`, `is_completed`), and `ON DELETE CASCADE` / `ON DELETE RESTRICT` foreign keys are never altered by Hibernate auto-DDL.
- **`DatabaseInitializer` (`@Order(1)`)**: Ensures all 7 tables (`users`, `cab_slots`, `trips`, `bookings`, `itinerary_items`, `expenses`, `audit_logs`) and the additive `avatar_path` column exist safely.
- **`SeedService` (`@Order(2)`)**: Idempotently seeds starter cab slots and `traveler.demo@triproute.local` only when missing, leaving existing user accounts and workspace data untouched.
- **Password Compatibility (`PasswordHashService`)**: New accounts are hashed with `BCryptPasswordEncoder(10)`, while pre-existing Node.js accounts in `./data/triproute.db` (`<32hexSalt>:<128hexDerived>`) continue authenticating seamlessly via BouncyCastle `SCrypt.generate(..., N=16384, r=8, p=1, dkLen=64)`.

---

## 5. Migration Verification & Testing Report

### A. Automated JUnit 5 + MockMvc Integration Suite (`mvn -f backend/pom.xml test`)
Executed against an isolated temporary SQLite database covering 13 end-to-end test cases:
1. `fail01_rejectsUnauthenticatedAccess`: Verifies `401 UNAUTHORIZED` JSON envelope on protected `/api/trips`.
2. `norm00_healthAndDemoSessionWorkWithSeededWorkspace`: Verifies `/api/health`, `/api/auth/demo-session`, and seeded metrics (`tripsCount=4`, `availableCabSlots=5`).
3. `norm01_registersNewTravelerWithBcryptAndVerifiesLogin`: Registers traveler with BCrypt, strips `passwordHash`, verifies login.
4. `compat01_verifiesLegacyNodeScryptPasswordHashes`: Inserts a Node.js `scryptSync` formatted hash (`<salt>:<hex>`) and verifies successful login via Spring Boot `PasswordHashService`.
5. `edge01_rejectsDuplicateEmailWithConflict`: Verifies `409 CONFLICT` on duplicate registration.
6. `fail02_rejectsTripWhenEndDateEarlierThanStartDate`: Verifies `400 VALIDATION_ERROR` on invalid date range.
7. `norm02_createsTripItineraryExpenseAndAggregatesMetrics`: Verifies trip creation, itinerary add/toggle (`isCompleted: true`), expense add, and live trip metric aggregation.
8. `norm03_edge02_booksCabSlotAtomicallyAndBlocksOverCapacity`: Verifies atomic booking seat decrement, fare calculation, and `409 CONFLICT` over-capacity protection.
9. `fail03_preventsCrossUserIdorAndNonAdminSlotCreation`: Verifies `403 FORBIDDEN` on cross-user trip read, cross-user booking cancel, and traveler `POST /api/cab-slots`.
10. `norm04_edge03_reschedulesAndCancelsBookingWith85PercentRefund`: Verifies atomic slot swap, `rescheduled` status, `85%` refund calculation, `paymentStatus=refunded`, and `409` on double cancellation.
11. `norm05_exportsFormulaSafeCsvAndRecordsActorAuditLogs`: Verifies CSV formula injection neutralization (`"'=CMD('calc')"`) and actor-scoped audit logs.
12. `norm06_fail04_uploadsValidPngAvatarRejectsSpoofedBytesAndRemovesAvatar`: Verifies magic-byte validation rejects spoofed base64 (`400`), accepts valid PNG (`200`, returns `/uploads/avatars/*.png`), and deletes avatar cleanly.
13. `norm07_adminBootstrapAndCabSlotCreationAndCleanup`: Verifies first-admin claim, second-claim `409` rejection, admin cab slot creation, and expense/itinerary/trip deletion.

### B. Live Full-Stack Verification (`Vite :3000` → `Spring Boot :8081` + `./data/triproute.db`)
- `GET http://127.0.0.1:3000/` → `HTTP 200` (Frontend SPA served cleanly)
- `GET http://127.0.0.1:3000/api/health` → `{"success":true,"data":{"status":"ok","service":"triproute-api"}}`
- `GET http://127.0.0.1:3000/api/auth/bootstrap-status` → `{"success":true,"data":{"adminClaimed":true,"requiresEnvPasscode":false}}`
- `GET http://127.0.0.1:3000/api/docs-json` → `HTTP 200` (OpenAPI 3 JSON)
- `POST http://127.0.0.1:3000/api/auth/demo-session` → Authenticated `traveler.demo@triproute.local`
- `GET http://127.0.0.1:3000/api/reports/summary` → `tripsCount: 4`, `upcomingTrips: 2`, `ongoingTrips: 1`, `pastTrips: 1`, `activeBookings: 3`, `availableCabSlots: 5`, `totalBudget: 93000.0`, `totalSpent: 30350.0`
- `GET http://127.0.0.1:3000/api/trips` & `/api/bookings` & `/api/cab-slots` & `/api/trips/trip-ongoing-01/expenses` & `/api/reports/export.csv` → Verified against live preserved SQLite database.
- `GET http://127.0.0.1:3000/api/trips` (unauthenticated) → `HTTP 401 UNAUTHORIZED`
- `GET http://127.0.0.1:3000/api/nonexistent-endpoint` → `HTTP 404 NOT_FOUND`

### C. Frontend Typecheck & Production Build
- `npm run lint` (`tsc --noEmit`): Passed with zero errors.
- `npm run build` (`vite build`): Succeeded cleanly (`dist/` compiled with zero errors).
