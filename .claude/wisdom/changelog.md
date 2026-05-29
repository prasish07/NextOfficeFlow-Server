# Changelog — NextOfficeFlow Main Server

---

## Fixed

### 2026-05-27 — BUG-001: forEach(async) replaced with Promise.all(map(async))
**Files changed:**
- `src/controllers/employee.controller.ts` — `notifyAdminAndHRAboutEmployeeEndDates`
- `src/controllers/project.controller.ts` — `autoNotifyPMAdminAndAssigneeEmployeeAboutDueProject`, `autoNotifyPMAdminAndAssigneeEmployeeAboutDueProjectOneWeekBefore`
- `src/controllers/ticket.controller.ts` — `autoNotifyAdminAndAssigneeAboutDueTicketsOneWeekBefore`, `autoNotifyAdminAndAssigneeAboutOverdueTickets`
- `src/utils/notification.helper.ts` — `createNotificationAll`, `createNotificationByRole`

**What changed:** All `forEach(async () => {})` replaced with `await Promise.all(array.map(async () => {}))`

---

### 2026-05-27 — BUG-002: notification.save() not awaited
**Files changed:** `src/utils/notification.helper.ts`
**What changed:** Added `await` before every `notification.save()` call.

---

### 2026-05-27 — BUG-003: Wrong "Project not found" in ticket controller
**Files changed:** `src/controllers/ticket.controller.ts`
**What changed:** All 5 instances of `"Project not found"` replaced with `"Ticket not found"`.

---

### 2026-05-27 — BUG-004: Unused updateUser in changePassword
**Files changed:** `src/controllers/auth.controller.ts`
**What changed:** Replaced `findOneAndUpdate` pattern with `user.save()` using the already-loaded `user` instance.

---

### 2026-05-27 — BUG-005: Unused removeRequest in deleteRequest
**Files changed:** `src/controllers/request.controller.ts`
**What changed:** Assigned result to `deleted` and added null check.

---

### 2026-05-27 — BUG-006: Unused comments/attachments in deleteProject
**Files changed:** `src/controllers/project.controller.ts`
**What changed:** Removed variable assignments, just `await` the delete operations.

---

### 2026-05-27 — BUG-007: Duplicate Attendance.find() in getAllTimeAttendance
**Files changed:** `src/controllers/attendance.controller.ts`
**What changed:** Removed unused `totalAttendance` query.

---

### 2026-05-27 — BUG-008: Deprecated findByIdAndRemove
**Files changed:** 5 controller files
**What changed:** All `findByIdAndRemove` → `findByIdAndDelete`.

---

### 2026-05-27 — BUG-009: ._doc internal Mongoose API
**Files changed:** `src/controllers/auth.controller.ts`, `src/controllers/employee.controller.ts`
**What changed:** `...details._doc` → `...details.toObject()`, `...userInfo._doc` → `...userInfo.toObject()`.

---

### 2026-05-27 — SEC-001: Predictable default employee password
**Files changed:** `src/controllers/employee.controller.ts`, `src/utils/auth.helper.ts`
**What changed:** Replaced `${firstName}@123` with `generateTempPassword()` (crypto.randomBytes). New password is emailed to the employee via `sentEmail`.

---

### 2026-05-27 — SEC-002: Synchronous bcrypt
**Files changed:** `src/utils/auth.helper.ts`, all callers
**What changed:** `hashPassword` now uses `bcrypt.hash()` (async). All callers updated to `await hashPassword(...)`.

---

### 2026-05-27 — SEC-003: Cookie domain hardcoded
**Files changed:** `src/utils/auth.helper.ts`, `src/config/config.ts`
**What changed:** Cookie domain now reads from `process.env.COOKIE_DOMAIN`.

---

### 2026-05-27 — SEC-005: /employee GET missing auth
**Files changed:** `src/routes/employee.ts`
**What changed:** Added `validateToken` middleware to `GET /employee`.

---

### 2026-05-27 — SEC-006: No rate limiting on auth routes
**Files changed:** `src/routes/auth.ts`, added `src/middleware/rateLimiter.ts`
**What changed:** `authLimiter` (10/15min) on login, register, forgetPassword. `pinLimiter` (5/5min) on verification and password reset.

---

### 2026-05-27 — SEC-007: PIN expiry was 130000ms (2m10s)
**Files changed:** `src/controllers/auth.controller.ts`, `src/constants/time.ts`
**What changed:** Replaced `130000` with `PIN_EXPIRY_MS = 10 * 60 * 1000` (10 minutes).

---

### 2026-05-27 — QUA-005: Inconsistent response shape (msg → message)
**Files changed:** `src/controllers/auth.controller.ts`
**What changed:** `{ msg: "User created" }` → `{ message: "User created successfully" }`.

---

### 2026-05-27 — QUA-010: Magic numbers replaced with named constants
**Files changed:** `src/controllers/attendance.controller.ts`, new `src/constants/time.ts`
**What changed:** All magic numbers (9, 17, 4, 1) replaced with `OFFICE_START_HOUR`, `OFFICE_END_HOUR`, `MAX_BREAKS_PER_DAY`, `MAX_BREAK_DURATION_HOURS`.

---

### 2026-05-27 — EXTRA BUG: Notification model userId was String (should be ObjectId)
**Files changed:** `src/modals/notification.ts`
**What changed:** `userId: { type: String }` → `userId: { type: ObjectId, ref: "User" }`. This caused notifications to store `[object Object]` when passed a populated Mongoose document.

---

### 2026-05-27 — EXTRA BUG: markAbsentEmployeesForToday date boundary bug
**Files changed:** `src/controllers/attendance.controller.ts`
**What changed:** Date query now uses `startOfToday` (midnight) instead of `new Date(currentDay)` (exact runtime timestamp). The old code would miss any check-ins from earlier in the day.

---

### 2026-05-27 — Tests added
**Files added:**
- `src/__tests__/setup.ts` — MongoDB in-memory setup/teardown
- `src/__tests__/constants.test.ts` — 6 tests for time constants
- `src/__tests__/auth.helper.test.ts` — 10 tests for auth utilities
- `src/__tests__/notification.helper.test.ts` — 5 tests for notification helpers
- `src/__tests__/cron.jobs.test.ts` — 5 tests for cron attendance logic

**Total: 26 tests, all passing.**

---

### 2026-05-27 — QUA-001/002/003/004: Folder and file typos fixed
**What changed:**
- `src/modals/` renamed to `src/models/`
- `src/contants/conts.ts` renamed to `src/constants/consts.ts`
- `src/controllers/calender.controller.ts` → `calendar.controller.ts`
- `src/routes/calander.ts` → `calendar.ts`
- All imports updated across the codebase

---

### 2026-05-27 — ARCH: Service layer extracted
**Files added:** `src/services/auth.service.ts`, `src/services/employee.service.ts`, `src/services/project.service.ts`
**What changed:** Business logic extracted from controllers into a dedicated service layer. Controllers are now thin HTTP handlers that delegate to services and call `sendSuccess()`/`sendCreated()`.

---

### 2026-05-27 — ARCH: Zod validators added
**Files added:** `src/validators/auth.validator.ts`, `src/validators/employee.validator.ts`, `src/validators/project.validator.ts`, `src/validators/ticket.validator.ts`, `src/validators/request.validator.ts`
**Files added:** `src/middleware/validate.ts`
**What changed:** All request bodies now validated with Zod schemas before controllers run. `validate(schema)` middleware added to all mutating routes.

---

### 2026-05-27 — ARCH: Winston logger added
**Files added:** `src/utils/logger.ts`, `src/utils/response.ts`
**What changed:** Replaced all `console.log` calls with structured Winston logger (colorized in dev, JSON in prod). Added `sendSuccess()`, `sendCreated()`, `sendNoContent()` response helpers.

---

### 2026-05-27 — ARCH: TypeScript type improvements
**Files added:** `src/types/api.ts`, `src/types/roles.ts`, `src/types/express.d.ts`
**What changed:** Added `UserRole` union type, `ROLES` constants, augmented `Express.Request` with `.user`, added full API response type definitions.

---

## Pending

Issues still to fix (from 00-overview.md):
- QUA-007 — `any` types scattered throughout controllers
- PER-001 to PER-007 — Performance improvements (N+1 queries, pagination, aggregation)
