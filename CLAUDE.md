# NextOfficeFlow — Main Backend Server

## What This Service Does
The **core REST API** for NextOfficeFlow — an HR & Project Management system.
Handles authentication, employees, projects, tickets, attendance, requests,
notifications, appraisals, and calendar events.

- Runs on: **port 5002** (dev)
- Accessed via: Gateway on port 5000 (prefix `/api/v1`)
- Database: MongoDB

---

## System Architecture

```
Browser / Frontend (3000)
        │
        ▼
  Gateway (5000)          ← fast-gateway proxy
    ├── /api/v1/announcement  → Announcement Service (5001)
    └── /api/v1               → THIS SERVER (5002)
                                      │
                                      ▼
                                  MongoDB
```

---

## Tech Stack

| Layer | Library |
|---|---|
| Framework | Express.js 4 |
| Language | TypeScript → compiled to `dist/` |
| Database | MongoDB via Mongoose 7 |
| Auth | JWT (jsonwebtoken) + bcryptjs |
| Cookie | cookie-parser (signed cookies) |
| Email | Nodemailer |
| Scheduler | node-cron |
| Security | helmet, cors |
| Error handling | express-async-errors + customError |
| Build | `tsc` → `dist/`, run with nodemon |
| Start | `npm start` → concurrently runs `tsc -w` + `nodemon dist/app.js` |

---

## Folder & File Map

```
src/
├── app.ts                        # Entry point: Express setup, cron jobs, DB connect, server start
│
├── config/
│   └── config.ts                 # Loads ALL env vars → exports typed `config` object
│                                 # Keys: mongo.url, server.port, jwt.secret, jwt.lifetime,
│                                 #       google.*, email, password, githubToken, isProduction,
│                                 #       leaveDetails.availableLeaves (hardcoded 12)
│
├── contants/                     ⚠️ TYPO — should be `constants/`
│   └── conts.ts                  ⚠️ TYPO — should be `consts.ts`
│                                 # Contains: CREATE_REPO (GitHub API URL)
│
├── controllers/                  # Business logic — one file per domain
│   ├── appraisal.controller.ts   # Appraisal CRUD
│   ├── attachment.controller.ts  # File attachment CRUD (linked to project/ticket)
│   ├── attendance.controller.ts  # Check-in, check-out, break, manual, cron: markAbsent
│   ├── auth.controller.ts        # login, register, signOut, Google OAuth, verify, password reset
│   ├── calender.controller.ts    ⚠️ TYPO — should be `calendar.controller.ts`
│   │                             # Calendar event CRUD
│   ├── comment.controller.ts     # Comment CRUD (linked to project/ticket)
│   ├── employee.controller.ts    # Employee CRUD, leave details, resignation, cron: createLeaveDetailEveryYear
│   ├── notification.controller.ts# Get/mark-read notifications
│   ├── project.controller.ts     # Project CRUD, assignees, GitHub link, cron: overdue notify
│   ├── request.controller.ts     # HR request CRUD (leave/overtime/allowance/attendance)
│   └── ticket.controller.ts      # Ticket CRUD, grading, cron: overdue notify
│
├── db/
│   └── DbConnect.ts              # mongoose.connect() wrapper
│
├── errors/
│   └── customError.ts            # class CustomAPIError extends Error { statusCode }
│                                 # Used everywhere: throw new customAPIErrors(msg, StatusCodes.X)
│
├── middleware/
│   ├── auth.middleware.ts        # validateToken (reads cookie or Bearer header → sets req.user)
│   │                             # authorizePermission(...roles) — role guard
│   │                             # CustomerRequestInterface — extended Request type with .user
│   │                             # lockUser() — EMPTY STUB, never implemented
│   ├── errorHandler.ts           # Global Express error handler (uses customError)
│   ├── getGoogleOauthUrl.ts      # Generates Google OAuth2 redirect URL
│   └── notFound.ts               # 404 handler
│
├── modals/                       ⚠️ TYPO — should be `models/`
│   ├── appraisal.ts              # Appraisal model
│   ├── attachment.ts             # Attachment { attachment: URL, userId, projectId?, ticketId? }
│   ├── attendance.ts             # Attendance { userId, date, checkIn, checkOut, breaks[], status, overtime }
│   ├── calender.ts               ⚠️ TYPO — CalendarEvent { title, description, start, end, type }
│   ├── comment.ts                # Comment { comment, userId, projectId?, ticketId? }
│   ├── employee.ts               # Employee + exports LeaveDetail (two models in one file)
│   ├── notification.ts           # Notification { userId, message, link, type, read }
│   ├── project.ts                # Project { title, description, startDate, endDate, assigneeId[], userId, status, progress, githubRepo, attachments[] }
│   ├── request.ts                # Request + exports Leave, Allowance, Overtime, AttendanceRequest (5 models in one file)
│   ├── ticket.ts                 # Ticket { title, status, type, assigneeId, reporterId, linkedProject, dueDate, estimatedTime, grade }
│   └── user.ts                   # User { email, password, role, verified, verificationPin, verificationPinExpires, isFirstTimePasswordChange }
│
├── routes/                       # Express routers — mount points, no /api/v1 prefix (gateway adds it)
│   ├── appraisal.ts
│   ├── attachment.ts
│   ├── attendance.ts
│   ├── auth.ts
│   ├── calander.ts               ⚠️ TYPO — should be `calendar.ts`
│   ├── comment.ts
│   ├── employee.ts
│   ├── index.ts                  # Aggregates all routers into one: router.use(auth), router.use(employee), ...
│   ├── notification.ts
│   ├── project.ts
│   ├── request.ts
│   └── ticket.ts
│
└── utils/
    ├── auth.helper.ts            # createToken, verifyToken, hashPassword, comparePassword, attachCookiesToResponse
    ├── helper.ts                 # dateFormatter(date) → "Jan 1, 2024" formatted string
    ├── mailTransporter.ts        # Nodemailer transport, sentEmail(to, html, subject), sentEmailFrom, generatePin()
    └── notification.helper.ts   # createNotification({userId}), createNotificationByRole({role}), createNotificationAll
```

---

## Complete API Endpoint Map

### Auth  (`routes/auth.ts` → `controllers/auth.controller.ts`)
| Method | Endpoint | Handler | Guards |
|--------|----------|---------|--------|
| POST | `/user/login` | `login` | public |
| POST | `/user/register` | `register` | public |
| POST | `/user/sign-out` | `signOut` | token |
| POST | `/oauth` | `getGoogleOauthUrl` | public |
| POST | `/oauth/google` | `googleOauthHandler` | public |
| GET | `/user/info` | `getUserInfo` | token |
| POST | `/user/verification` | `singleUserVerification` | public |
| POST | `/user/changePassword` | `changePassword` | token |
| POST | `/user/sentCode/resetPassword` | `forgetPassword` | public |
| POST | `/user/resetPassword` | `resetPassword` | public |
| POST | `/user/resetPassword/verify` | `verifyPin` | public |

### Employee  (`routes/employee.ts` → `controllers/employee.controller.ts`)
| Method | Endpoint | Handler | Guards |
|--------|----------|---------|--------|
| POST | `/employee` | `createEmployee` | HR, admin |
| GET | `/employee` | `getAllEmployees` | ⚠️ **public — no token!** |
| GET | `/employee/me/:id?` | `getEmployeeByUserId` | token |
| GET | `/user/information/:userId` | `getUserInformation` | token |
| GET | `/employee/all` | `getAllUserWithEmployeeRole` | token |
| POST | `/user/resignation` | `sentResignationMail` | employee, PM |
| GET | `/employee/:employeeId` | `getEmployee` | token |
| PATCH | `/employee/:employeeId` | `updateEmployee` | HR, admin, PM, employee |
| DELETE | `/employee/:employeeId` | `deleteEmployee` | HR, admin |

### Project  (`routes/project.ts` → `controllers/project.controller.ts`)
| Method | Endpoint | Handler | Guards |
|--------|----------|---------|--------|
| POST | `/project` | `createProject` | PM, admin |
| GET | `/project` | `getAllProject` | employee, admin, PM |
| GET | `/project/counts` | `getProjectStatusCount` | employee, admin, PM |
| PATCH | `/project/:id/github` | `linkGitHub` | PM, admin |
| PUT | `/project/:id/github` | `CreateAndLinkGitHub` | PM, admin |
| POST | `/project/:id/addAssignee` | `addAssigneeToProject` | PM, admin |
| GET | `/project/:id` | `getProject` | employee, admin, PM |
| PATCH | `/project/:id` | `updateProject` | PM, admin |
| DELETE | `/project/:id` | `deleteProject` | PM, admin |
| GET | `/project/:id/tickets` | `getProjectTickets` | employee, admin, PM |
| POST | `/project/attachment` | `addAttachmentToProject` | employee, PM, admin |
| DELETE | `/project/:id/:attachmentId` | `removeAttachmentFromProject` | PM |
| POST | `/project/removeMany` | `RemoveProjects` | PM, admin |

### Ticket  (`routes/ticket.ts` → `controllers/ticket.controller.ts`)
| Method | Endpoint | Handler | Guards |
|--------|----------|---------|--------|
| POST | `/ticket` | `createTicket` | PM, admin |
| GET | `/ticket` | `getTickets` | PM, admin, employee |
| POST | `/ticket/removeMany` | `RemoveTickets` | PM, admin |
| GET | `/ticket/:id` | `getOneTicket` | employee, admin, PM |
| PATCH | `/ticket/:id` | `updateTicket` | employee, admin, PM |
| DELETE | `/ticket/:id` | `deleteTicket` | PM, admin |
| PATCH | `/ticket/:id/grading` | `updateGrading` | PM, admin (not employee) |

### Attendance  (`routes/attendance.ts` → `controllers/attendance.controller.ts`)
| Method | Endpoint | Handler | Guards |
|--------|----------|---------|--------|
| POST | `/attendance/checkin` | `checkIn` | employee, PM |
| PATCH | `/attendance/break` | `breakManagement` | employee, PM |
| POST | `/attendance/checkout` | `checkOut` | employee, PM |
| GET | `/attendance/all` | `getAllTimeAttendance` | HR, admin |
| POST | `/attendance/manual` | `manualAttendance` | HR, admin |
| PATCH | `/attendance/manual/:id` | `updateAttendance` | HR, admin |
| GET | `/attendance/me/today` | `getAttendanceByUserIdAndToday` | token |
| GET | `/attendance/employee/:userId?` | `getAttendanceByUserId` | token |
| GET | `/attendance/today/total` | `getTodayTotalAttendance` | token |
| GET | `/attendance/today/uncheck` | `getTodayUnCheckedEmployees` | token |
| GET | `/attendance/:id` | `getSingleAttendance` | HR, admin |

### Request  (`routes/request.ts` → `controllers/request.controller.ts`)
| Method | Endpoint | Handler | Guards |
|--------|----------|---------|--------|
| POST | `/request` | `createRequest` | token |
| GET | `/request` | `getRequests` | token (own requests) |
| GET | `/request/count` | `getUserRequestCount` | admin, HR |
| GET | `/request/pm/request` | `getPMRequestedRequest` | PM |
| GET | `/request/count/:countType` | `getUserRequestCount` | token |
| GET | `/request/:id` | `getRequest` | token |
| PATCH | `/request/:id` | `updateRequest` | admin, HR, PM |
| DELETE | `/request/:id` | `deleteRequest` | token |
| GET | `/requests` | `getAllRequests` | admin, HR, PM |

---

## Cron Jobs  (`app.ts`)

| Cron Schedule | Time | Handler | Purpose |
|---|---|---|---|
| `0 22 * * *` | 10:00 PM daily | `markAbsentEmployeesForToday` | Marks employees with no check-in as absent |
| `44 1 * * *` | 1:44 AM daily | `createLeaveDetailEveryYear` | Creates leave records for new year |
| `59 23 * * *` | 11:59 PM daily | `autoNotifyPMAdminAndAssigneeEmployeeAboutDueProject` | Overdue project notify + status update |
| `59 23 * * *` | 11:59 PM daily | `autoNotifyPMAdminAndAssigneeEmployeeAboutDueProjectOneWeekBefore` | 1-week project warning |
| `59 23 * * *` | 11:59 PM daily | `notifyAdminAndHRAboutEmployeeEndDates` | Contract end warnings |
| `59 23 * * *` | 11:59 PM daily | `autoNotifyAdminAndAssigneeAboutOverdueTickets` | Overdue ticket notify + status update |
| `59 23 * * *` | 11:59 PM daily | `autoNotifyAdminAndAssigneeAboutDueTicketsOneWeekBefore` | 1-week ticket warning |

---

## Data Models Quick Reference

| Model | File | Collections Exported |
|---|---|---|
| User | `modals/user.ts` | `User` |
| Employee | `modals/employee.ts` | `Employee`, `LeaveDetail` |
| Project | `modals/project.ts` | `Project` |
| Ticket | `modals/ticket.ts` | `Ticket` |
| Attendance | `modals/attendance.ts` | `Attendance` |
| Request | `modals/request.ts` | `Request`, `Leave`, `Allowance`, `Overtime`, `AttendanceRequest` |
| Notification | `modals/notification.ts` | `Notification` |
| Comment | `modals/comment.ts` | `Comment` |
| Attachment | `modals/attachment.ts` | `Attachment` |
| CalendarEvent | `modals/calender.ts` | `CalendarEvent` |
| Appraisal | `modals/appraisal.ts` | `Appraisal` |

---

## Roles & Permissions

| Role | Can Do |
|---|---|
| `admin` | Everything |
| `HR` | Employee management, attendance admin, all requests, leave approval |
| `project manager` | Create/manage projects & tickets, approve own team's leave/overtime requests |
| `employee` | Own attendance, own requests, view assigned projects/tickets, update assigned tickets |

---

## Known Issues
See `.claude/wisdom/` for full tracked issue list with status and fix instructions.
Quick summary:
- `modals/` folder should be `models/` (naming)
- `contants/conts.ts` should be `constants/consts.ts` (naming)
- `calander.ts` / `calender.ts` should be `calendar.ts` (naming)
- `forEach(async)` bug in cron jobs — errors silently swallowed (see wisdom/02-bugs.md)
- `notification.save()` not awaited (see wisdom/02-bugs.md)
- N+1 queries in attendance/request controllers (see wisdom/04-performance.md)
- Synchronous bcrypt (see wisdom/01-security.md)
- Default employee password is predictable (see wisdom/01-security.md)

---

## Updated Architecture (post-refactor)

> ⚠️ The folder map in the Folder & File Map section above is outdated.
> Below is the current structure after the major refactor.

```
src/
├── controllers/   # THIN — delegate to services/, only handle HTTP
├── services/      # Business logic layer (auth, employee, project)
├── validators/    # Zod schemas for all request bodies
├── types/         # TypeScript union types (UserRole, ProjectStatus, etc.)
├── models/        # Mongoose models (was modals/ — renamed)
├── constants/     # Named constants (time.ts, consts.ts)
├── middleware/    # auth, validate, rateLimiter, errorHandler, notFound
├── routes/        # Express routers (validation wired in here)
└── utils/         # logger (Winston), response helpers, auth helpers, mail
```

### New files since initial CLAUDE.md:
- `src/services/auth.service.ts` — all auth business logic
- `src/services/employee.service.ts` — employee CRUD logic
- `src/services/project.service.ts` — project logic + MongoDB aggregation
- `src/validators/*.validator.ts` — Zod schemas (auth, employee, project, ticket, request)
- `src/types/api.ts` — ApiResponse, status union types
- `src/types/roles.ts` — UserRole union type + ROLES constants
- `src/types/express.d.ts` — Express Request augmentation
- `src/middleware/validate.ts` — validate(schema) middleware
- `src/middleware/rateLimiter.ts` — authLimiter + pinLimiter
- `src/utils/logger.ts` — Winston structured logger
- `src/utils/response.ts` — sendSuccess(), sendCreated() helpers
- `src/constants/time.ts` — OFFICE_START_HOUR, OFFICE_END_HOUR, PIN_EXPIRY_MS, etc.
