# Code Quality Issues — NextOfficeFlow Main Server

---

## QUA-001: Folder `modals/` should be `models/`
**Status:** [PENDING]
**Location:** `src/modals/` — all model files
**Severity:** 🟡 Medium

### What Was Bad
"Modals" refers to UI dialog boxes. The folder contains Mongoose **data models**.
This is a naming confusion that makes the codebase harder to understand.

```
src/modals/       ← ❌ means "popup dialog"
src/models/       ← ✅ means "data models / database schemas"
```

### How To Fix
Rename the folder:
```bash
mv src/modals src/models
```
Then update all imports across all files (find & replace `from "../modals/` → `from "../models/`).

---

## QUA-002: `contants/conts.ts` — double typo in folder and filename
**Status:** [PENDING]
**Location:** `src/contants/conts.ts`
**Severity:** 🟡 Low

### What Was Bad
```
src/contants/conts.ts   ← ❌ misspelled twice
src/constants/consts.ts ← ✅ correct
```

### How To Fix
```bash
mv src/contants src/constants
mv src/constants/conts.ts src/constants/consts.ts
```
Update import in `src/controllers/project.controller.ts:16`:
```typescript
import { CREATE_REPO } from "../constants/consts";
```

---

## QUA-003 & QUA-004: `calender` / `calander` should be `calendar`
**Status:** [PENDING]
**Locations:**
- `src/controllers/calender.controller.ts`
- `src/modals/calender.ts`
- `src/routes/calander.ts`
**Severity:** 🟡 Low

### What Was Bad
Three different files, two different misspellings (`calender` and `calander`).
Neither is correct — it should be `calendar`.

### How To Fix
```bash
mv src/controllers/calender.controller.ts src/controllers/calendar.controller.ts
mv src/modals/calender.ts src/models/calendar.ts
mv src/routes/calander.ts src/routes/calendar.ts
```
Update `src/routes/index.ts` import.

---

## QUA-005: Inconsistent API response shape
**Status:** [PENDING]
**Files:** All controllers
**Severity:** 🟡 Medium

### What Was Bad
The API returns different shapes depending on the endpoint — makes frontend parsing inconsistent:

```typescript
// Some endpoints use `msg`:
res.json({ msg: "User created" });                           // auth.controller.ts:129

// Most use `message`:
res.json({ message: "Employee created successfully" });      // employee.controller.ts

// Some wrap data in `data`:
res.json({ message: "...", data: employee });                // employee.controller.ts

// Others return it directly at root:
res.json({ project });                                       // project.controller.ts
res.json({ ticket });                                        // ticket.controller.ts
res.json({ projects });                                      // project.controller.ts

// Some have both message AND data, some have neither
```

### How To Fix
Pick one convention and apply it everywhere:
```typescript
// Recommended: always use { message, data }
res.status(200).json({ message: "Employee found", data: employee });
res.status(201).json({ message: "Project created", data: project });
// For lists:
res.status(200).json({ message: "Projects found", data: projects, total: projects.length });
```

---

## QUA-006: Duplicate HTML email templates
**Status:** [PENDING]
**Files:**
- `src/controllers/auth.controller.ts:56-64` (login — unverified user)
- `src/controllers/auth.controller.ts:305-313` (forgetPassword)
**Severity:** 🟡 Low

### What Was Bad
The PIN email template HTML is copy-pasted in two places with only the description text
changed. If the design needs updating, both places must be changed.

```typescript
// ❌ Nearly identical HTML strings in two functions
const boilerPlate = `<div style="...">
  <h3>${pin}</h3>
  <p>Please use this PIN to proceed</p>
</div>`;
```

### How To Fix
Extract to `src/utils/mailTransporter.ts`:
```typescript
export const buildPinEmailHtml = (pin: string | number, purpose: string): string => {
  return `<div style="font-family: Arial, sans-serif; background-color: #f2f2f2; padding: 20px;">
    <h2 style="color: #333;">Hello,</h2>
    <p style="color: #333;">Please use the following PIN to ${purpose}:</p>
    <div style="display: inline-block; background-color: #3498db; color: #fff; padding: 10px 20px; border-radius: 5px; margin-bottom: 20px;">
      <h3 style="margin: 0; font-size: 24px; font-weight: bold;">${pin}</h3>
    </div>
    <p style="color: #333;">If you did not request this, please ignore this email.</p>
    <p style="color: #333;">Thank you!</p>
  </div>`;
};
```
Usage: `buildPinEmailHtml(pin, "verify your email")` / `buildPinEmailHtml(pin, "change your password")`

---

## QUA-007: Extensive use of `any` type
**Status:** [PENDING]
**Files:** Nearly all controllers
**Severity:** 🟡 Medium

### What Was Bad
```typescript
// ❌ TypeScript's safety is bypassed with any
const userInfo: any = await Employee.findOne({ userId });
const filter: any = {};
employees.map(async (employee: any) => { ... });
let requestsData: any = await Promise.all(...);
```

### How To Fix
Use proper types. For filter objects, use MongoDB filter typing:
```typescript
import { FilterQuery } from "mongoose";
const filter: FilterQuery<IAttendance> = {};
```
For populated documents, create proper interfaces instead of using `any`.

---

## QUA-008: Role strings are untyped — should be union type
**Status:** [PENDING]
**Files:** All controllers and middleware
**Severity:** 🟡 Medium

### What Was Bad
```typescript
// ❌ "admin" | "HR" | "employee" | "project manager" are plain strings everywhere
if (user.role === "admin") { ... }
authorizePermission("HR", "admin")
```
Typos like `"project manger"` or `"Amdmin"` would pass TypeScript checks silently.

### How To Fix
```typescript
// src/types/roles.ts  (new file)
export type UserRole = "admin" | "HR" | "employee" | "project manager";

// Use in schema
role: {
  enum: ["admin", "HR", "employee", "project manager"] as UserRole[],
  type: String,
}
```

---

## QUA-009: Notification helpers are fire-and-forget
**Status:** [PENDING]
**File:** `src/utils/notification.helper.ts`
**Severity:** 🔴 Critical (related to BUG-001 and BUG-002)

### What Was Bad
All three notification helpers save notifications without awaiting:
```typescript
// ❌ In createNotificationAll and createNotificationByRole:
users.map((user) => {     // not Promise.all, not awaited
  const notification = new Notification({...});
  notification.save();    // not awaited
});
```
Notifications may silently fail to save.

### How To Fix
See BUG-001 and BUG-002 for the full fix.

---

## QUA-010: Magic numbers for time values
**Status:** [PENDING]
**Files:**
- `src/controllers/auth.controller.ts:44, 293` — `130000`
- `src/controllers/attendance.controller.ts:15, 42, 212` — `9`, `17`
- `src/utils/auth.helper.ts:42` — `1 * 24 * 60 * 60 * 1000`
**Severity:** 🟡 Low

### What Was Bad
```typescript
// ❌ What is 130000? What is 17? Not clear without reading context
const expirationTime = new Date().getTime() + 130000;
const status = checkIn.getHours() > 9 ? "late" : "onTime";
if (checkIn.getHours() >= 17) { throw ... }
```

### How To Fix
```typescript
// src/constants/time.ts (new file)
export const OFFICE_START_HOUR = 9;       // 9:00 AM
export const OFFICE_END_HOUR = 17;        // 5:00 PM
export const PIN_EXPIRY_MS = 10 * 60 * 1000;  // 10 minutes
export const TOKEN_EXPIRY_MS = 24 * 60 * 60 * 1000;  // 1 day
export const MAX_BREAK_DURATION_HOURS = 1;
export const MAX_BREAKS_PER_DAY = 4;
```
