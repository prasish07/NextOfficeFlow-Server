# Wisdom Overview — NextOfficeFlow Main Server

This folder tracks every issue found in this repo, why it was bad,
and how it was or should be fixed. Update status when a fix is applied.

## Status Tags
- `[PENDING]` — Found, not yet fixed
- `[FIXED]` — Fixed, see changelog.md for details
- `[WONTFIX]` — Acknowledged, intentionally not fixing

---

## Issue Index

### 🔴 Security Issues  (`01-security.md`)
| ID | Issue | Status |
|----|-------|--------|
| SEC-001 | Default employee password is predictable (`FirstName@123`) | [PENDING] |
| SEC-002 | `hashPassword` uses synchronous bcrypt — blocks event loop | [PENDING] |
| SEC-003 | Cookie domain hardcoded to `nextofficeflow.onrender.com` | [PENDING] |
| SEC-004 | `lockUser()` is an empty stub — was never implemented | [PENDING] |
| SEC-005 | `/employee` GET endpoint has no authentication | [PENDING] |
| SEC-006 | No rate limiting on login, PIN verification, password reset routes | [PENDING] |
| SEC-007 | PIN expiry is 130000ms (2m10s) — odd number, likely a typo | [PENDING] |

### 🟠 Bugs  (`02-bugs.md`)
| ID | Issue | Status |
|----|-------|--------|
| BUG-001 | `forEach(async)` in cron jobs — async errors silently swallowed | [PENDING] |
| BUG-002 | `notification.save()` not awaited — DB writes can fail silently | [PENDING] |
| BUG-003 | Wrong error message "Project not found" used in ticket controller | [PENDING] |
| BUG-004 | `updateUser` result unused in `changePassword` | [PENDING] |
| BUG-005 | `removeRequest` result unused in `deleteRequest` | [PENDING] |
| BUG-006 | `comments`/`attachments` variables unused in `deleteProject` | [PENDING] |
| BUG-007 | `Attendance.find()` called twice in `getAllTimeAttendance` (second result unused) | [PENDING] |
| BUG-008 | Deprecated `findByIdAndRemove` used in 3 controllers | [PENDING] |
| BUG-009 | `...details._doc` spreads Mongoose internal API (use `.toObject()`) | [PENDING] |

### 🟡 Code Quality  (`03-code-quality.md`)
| ID | Issue | Status |
|----|-------|--------|
| QUA-001 | Folder `modals/` should be `models/` | [PENDING] |
| QUA-002 | Folder `contants/` and file `conts.ts` should be `constants/consts.ts` | [PENDING] |
| QUA-003 | Route file `calander.ts` and controller `calender.controller.ts` should be `calendar` | [PENDING] |
| QUA-004 | Model file `calender.ts` should be `calendar.ts` | [PENDING] |
| QUA-005 | Inconsistent response shape — some use `msg`, others `message`; some wrap in `data`, others don't | [PENDING] |
| QUA-006 | Duplicate HTML email templates in `login` and `forgetPassword` | [PENDING] |
| QUA-007 | `any` type used extensively — TypeScript benefits lost | [PENDING] |
| QUA-008 | Role strings are untyped plain strings — should be a union type or enum | [PENDING] |
| QUA-009 | `createNotificationAll`, `createNotificationByRole` use `.map()` without awaiting — fire and forget | [PENDING] |
| QUA-010 | Magic numbers: `130000` (pin TTL), `17` (5PM), `9` (9AM) — should be named constants | [PENDING] |

### 🔵 Performance  (`04-performance.md`)
| ID | Issue | Status |
|----|-------|--------|
| PER-001 | N+1 query: `getAllTimeAttendance` fetches 1 Employee per attendance record | [PENDING] |
| PER-002 | N+1 query: `getRequests`/`getAllRequests`/`getPMRequestedRequest` fetch 1 Employee per request | [PENDING] |
| PER-003 | In-memory date filtering in request controller — should be pushed to MongoDB query | [PENDING] |
| PER-004 | Repeated date-filter logic copy-pasted 3 times across request functions | [PENDING] |
| PER-005 | No pagination on any list endpoint (`getAllEmployees`, `getAllProject`, etc.) | [PENDING] |
| PER-006 | `getProjectStatusCount` loops all projects in JS — should use MongoDB aggregation | [PENDING] |
| PER-007 | Working days calculation in `getAllTimeAttendance` loops day-by-day from Jan 1 | [PENDING] |
| PER-008 | `createLeaveDetailEveryYear` cron runs every night but comment says "1st January" | [PENDING] |
