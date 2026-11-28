# Deliverable 1: Codebase Audit & Reengineering Plan

**Target Legacy Repository:** `CSEProjects360/26CP360WEBMGMT0034-cab-booking-management-system`
**Guideline Baseline:** ISE SDLC-Based GitHub Project Adoption & Enhancement Guidelines

---

## 1. Legacy Codebase Audit Findings

A line-by-line inspection of the original Spring Boot + React repository revealed critical architectural, functional, and security defects:

### A. Architectural & Structural Code Smells
1. **God Controller (`ApiController.java`)**: A single controller class directly injected 7 JPA repositories (`UserRepository`, `RoleRepository`, `CategoryRepository`, `DepartmentRepository`, `RecordRepository`, `TransactionRepository`, `AuditLogRepository`), mixing HTTP routing, pagination, JSON serialization, authentication, and audit logging with **zero Service Layer**.
2. **Generic Template Abstraction Leak**: Instead of domain-aligned `Trip`, `Booking`, or `CabSlot` entities, the backend only stored generic `ManagedRecord` and `TransactionItem` rows. Meanwhile, `backend/config/seed.json` contained copy-pasted template artifacts (`"Cab Booking Event Ticket Request"`, `"Cab Booking Equipment Booking"`, `"Cab Booking Room Booking Slot"`).
3. **2,222-Line Monolithic Config (`frontend/src/project.config.ts`)**: Almost 55% of the entire codebase's line count sat inside a single untyped `any` configuration file hardcoding UI schemas, sidebar links, and static seed arrays.
4. **Disconnected Frontend & Dead Workflows**:
   - `DomainEntityPage.tsx` requested `/domain/${entity.name}` which **did not exist** in `ApiController.java`, causing a silent 404 catch (`catch { setItems(seedRows); }`) that rendered static mock arrays instead of persisting data.
   - `WorkflowPage.tsx` rendered 5 static numbered step cards with zero interactive forms or state mutations.

### B. Security Gaps & Non-Functional Failures
1. **Unauthenticated Protected Routes**: `ApiController.java` never validated the `Authorization` header on `/records`, `/transactions`, `/users`, `/reports/summary`, or `/audit-logs`. Any unauthenticated client could read user records or mutate state.
2. **Broken Token Generation**: `POST /api/auth/login` returned `Base64(email + ":cab-booking-management-system")`—an unsigned, trivially forgeable string rather than an HMAC/JWT-signed token.
3. **Hardcoded Credentials & `localStorage` Token Exposure**: `LoginPage.tsx` pre-filled `admin@example.com / Admin@123` in client source code and stored tokens in `localStorage`.
4. **Wildcard CORS Policy**: `WebConfig.java` configured `allowedOrigins("*").allowedMethods("*").allowedHeaders("*")` globally on `/api/**`.
5. **Hardcoded Audit Actor**: `ApiController.writeAudit()` hardcoded `log.actor = "admin@example.com"` regardless of who triggered the mutation.
6. **Zero Input Validation & Missing Ownership Checks**: Requests bound raw JPA entities directly (`@RequestBody ManagedRecord`) with no date checks, positive numeric bounds, or per-user ownership checks.

### C. ISE Guidelines Violations
- **Phase 2 (SRS & NFRs)**: Lacked non-functional security specifications and real domain user stories.
- **Phase 3 (Design & Architecture)**: No layered separation of concerns (`routes/`, `controllers/`, `services/`, `models/`, `config/`), and no custom domain ER/API contracts.
- **Phase 4 (Implementation & Code Quality)**: Dead `/domain/*` routes and silent error swallowing broke core reservation workflows.
- **Phase 5 (Testing)**: No executable automated test suite covering edge cases or failure modes.

---

## 2. Reengineering Plan

| Area | Legacy State | Reengineered Target |
| :--- | :--- | :--- |
| **Backend Layering** | Monolithic `ApiController.java` | Strict `routes/ → controllers/ → services/ → models/ → config/` pipeline |
| **Domain Database** | Generic `records` & `transactions` | Normalized SQLite tables: `users`, `cab_slots`, `trips`, `bookings`, `itinerary_items`, `expenses`, `audit_logs` |
| **Authentication & AuthZ** | Unsigned Base64 + `localStorage` + unauthenticated routes | `scrypt` salted password hashing, HMAC-SHA256 Bearer tokens held in React memory, `requireAuth` + resource ownership checks |
| **Frontend Architecture** | 2,222-line `project.config.ts` + silent 404 mocks | Modular `types/`, `services/`, `context/`, `components/`, `pages/` connected to live SQLite APIs |
| **New User Capabilities** | Static dashboard counters | Dedicated **User Trip Dashboard** (Upcoming/Ongoing/Past), **Itinerary Checklist**, **Expense & Budget Tracker**, **Transactional Cab Booking/Reschedule/Cancel**, **Profile Preferences** |
| **Verification** | Manual screenshots only | Automated `node:test` integration suite testing Normal, Edge, and Failure modes |
