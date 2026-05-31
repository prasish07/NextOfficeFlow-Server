# Performance Issues — NextOfficeFlow Main Server

---

## PER-001: N+1 Query in `getAllTimeAttendance`
**Status:** [PENDING]
**File:** `src/controllers/attendance.controller.ts:298-308`
**Severity:** 🟠 High

### What Was Bad
For every attendance record, a separate DB query fetches the employee:
```typescript
// ❌ 100 attendance records = 101 DB round trips
const allTimeAttendance = await Attendance.find(filter);  // 1 query

const attendanceWithEmployeeData = await Promise.all(
  allTimeAttendance.map(async (attendance) => {
    const employee = await Employee.findOne({ userId: attendance.userId });  // N queries!
    return { employeeName: employee?.name, ...attendance.toJSON() };
  })
);
```

### How To Fix
Use Mongoose `populate()` OR fetch all employees once and map by userId:
```typescript
// ✅ Option A: populate (requires userId ref in Attendance model)
const allTimeAttendance = await Attendance.find(filter)
  .populate({ path: "userId", model: "Employee" })
  .sort({ date: -1 });

// ✅ Option B: single batch fetch
const allTimeAttendance = await Attendance.find(filter).sort({ date: -1 });
const userIds = [...new Set(allTimeAttendance.map(a => a.userId.toString()))];
const employees = await Employee.find({ userId: { $in: userIds } });
const employeeMap = new Map(employees.map(e => [e.userId.toString(), e]));

const attendanceWithEmployeeData = allTimeAttendance.map(attendance => {
  const employee = employeeMap.get(attendance.userId.toString());
  return { employeeName: employee?.name ?? "Unknown", ...attendance.toJSON() };
});
```

---

## PER-002: N+1 Query in request controllers
**Status:** [PENDING]
**Files:**
- `src/controllers/request.controller.ts:196-208` (`getRequests`)
- `src/controllers/request.controller.ts:496-508` (`getAllRequests`)
- `src/controllers/request.controller.ts:615-628` (`getPMRequestedRequest`)
**Severity:** 🟠 High

### What Was Bad
Same pattern as PER-001 — one `Employee.findOne()` per request record.

### How To Fix
Same batch-fetch approach as PER-001. Extract to shared helper since this pattern
appears in 3 functions:
```typescript
// src/utils/helper.ts — add this helper
export const enrichWithEmployeeData = async (items: { userId: any }[]) => {
  const userIds = [...new Set(items.map(i => i.userId?.toString()).filter(Boolean))];
  const employees = await Employee.find({ userId: { $in: userIds } });
  const map = new Map(employees.map(e => [e.userId.toString(), e]));
  return items.map(item => ({
    employeeName: map.get(item.userId?.toString())?.name ?? "Unknown",
    employeePosition: map.get(item.userId?.toString())?.position ?? "Unknown",
    ...item,
  }));
};
```

---

## PER-003: In-memory date filtering that should be in MongoDB
**Status:** [PENDING]
**Files:**
- `src/controllers/request.controller.ts:219-257` (`getRequests`)
- `src/controllers/request.controller.ts:519-557` (`getAllRequests`)
- `src/controllers/request.controller.ts:638-676` (`getPMRequestedRequest`)
**Severity:** 🟠 High

### What Was Bad
All requests are fetched from DB then filtered in Node.js memory:
```typescript
// ❌ Fetches ALL requests, then filters in memory — extremely wasteful
const requests = await Requests.find(filter);
// ...
requestsData = requestsData.filter((request: any) => {
  if (request.requestType === "leave")
    return new Date(request.leaveId.startDate) >= new Date(startDate as string)
       && new Date(request.leaveId.startDate) <= new Date(endDate as string);
});
```

### How To Fix
Build the date condition into the MongoDB query using `$lookup` + `$match` pipeline,
or use the populated result's date in a smarter filter. At minimum, pass it to MongoDB:
```typescript
// For requests with embedded date (attendance, allowance):
if (startDate && endDate) {
  filter.createdAt = {
    $gte: new Date(startDate as string),
    $lte: new Date(endDate as string),
  };
}
```
For cross-collection dates (leave.startDate), use `$lookup` aggregation.

---

## PER-004: Date-filter logic copy-pasted 3 times
**Status:** [PENDING]
**File:** `src/controllers/request.controller.ts`
**Severity:** 🟡 Medium

### What Was Bad
The same 40-line if/else date filter block appears verbatim in:
- `getRequests` (line ~219)
- `getAllRequests` (line ~519)
- `getPMRequestedRequest` (line ~638)

Any change (adding a new request type, fixing a bug) must be done in 3 places.

### How To Fix
Extract to a utility function:
```typescript
// src/utils/helper.ts
export const applyDateFilter = (
  data: any[],
  selectedType: string | undefined,
  startDate: string | undefined,
  endDate: string | undefined
): any[] => {
  if (!startDate || !endDate) return data;
  const start = new Date(startDate);
  const end = new Date(endDate);

  return data.filter((item: any) => {
    const dateMap: Record<string, Date | undefined> = {
      leave: item.leaveId?.startDate,
      overtime: item.overtimeId?.date,
      allowance: item.allowanceId?.date,
      attendance: item.attendanceId?.date,
    };
    const date = dateMap[selectedType ?? ""];
    if (!date) return true;
    return new Date(date) >= start && new Date(date) <= end;
  });
};
```

---

## PER-005: No pagination on any list endpoint
**Status:** [PENDING]
**Files:** All controller `getAll*` functions
**Severity:** 🟠 High

### What Was Bad
```typescript
// ❌ Returns entire collection — will break with real data
const employees = await Employee.find();
const allTimeAttendance = await Attendance.find(filter);
const requests = await Requests.find(filter);
const projects = await Project.find(filter);
```

### How To Fix
Add page/limit query params:
```typescript
// In any list endpoint:
const page = parseInt(req.query.page as string) || 1;
const limit = parseInt(req.query.limit as string) || 20;
const skip = (page - 1) * limit;

const [data, total] = await Promise.all([
  Employee.find().skip(skip).limit(limit),
  Employee.countDocuments(),
]);

res.json({
  data,
  pagination: { page, limit, total, pages: Math.ceil(total / limit) },
});
```

---

## PER-006: `getProjectStatusCount` — in-memory aggregation
**Status:** [PENDING]
**File:** `src/controllers/project.controller.ts:232-268`
**Severity:** 🟡 Medium

### What Was Bad
```typescript
// ❌ Loads ALL projects into memory, counts in JS
const projects = await Project.find();
let toDo = 0, onGoing = 0, completed = 0, overDue = 0, cancel = 0;
projects.forEach((project) => {
  if (project.status === "To-Do") toDo++;
  // ...
});
```

### How To Fix
Use MongoDB aggregation:
```typescript
// ✅ Aggregation — counting happens in DB, no data transfer
const counts = await Project.aggregate([
  {
    $group: {
      _id: "$status",
      count: { $sum: 1 },
    },
  },
]);
const overDue = await Project.countDocuments({
  endDate: { $lt: new Date() },
  status: { $nin: ["completed", "cancelled", "overdue"] },
});
```

---

## PER-007: Working days calculation loops day-by-day
**Status:** [PENDING]
**File:** `src/controllers/attendance.controller.ts:265-274`
**Severity:** 🟡 Low

### What Was Bad
```typescript
// ❌ Loops every day from Jan 1 to today — up to 365 iterations in December
for (let d = startOfYear; d <= currentDate; d.setDate(d.getDate() + 1)) {
  if (d.getDay() !== 0 && d.getDay() !== 6) {
    totalWorkingDays++;
  }
}
```

### How To Fix
Calculate mathematically:
```typescript
const totalWeeks = Math.floor(daysSinceStartOfYear / 7);
const remainingDays = daysSinceStartOfYear % 7;
const startDayOfWeek = startOfYear.getDay();
// Count weekdays in remaining days...
```
Or use a library like `date-fns` which has `eachDayOfInterval` + `isWeekend`.

---

## PER-008: `createLeaveDetailEveryYear` cron runs daily despite comment saying yearly
**Status:** [PENDING]
**File:** `src/app.ts:69-76`
**Severity:** 🟡 Low

### What Was Bad
```typescript
// ❌ Comment says "1st January every year" but the cron runs EVERY DAY at 1:44am
cron.schedule("44 1 * * *", async () => {
  console.log("Running cron job at 1 am on 1st January every year"); // comment is WRONG
  await createLeaveDetailEveryYear();
});
```
The cron expression `44 1 * * *` = every day at 1:44am.
The expression for "1st of January only" = `44 1 1 1 *`.

The function itself has a `findOne` guard so it won't create duplicates, but the daily
execution is wasteful and the misleading comment is dangerous.

### How To Fix
Either run it daily (with the idempotent check — current behavior is functionally OK):
```typescript
cron.schedule("44 1 * * *", ...) // update comment to "daily at 1:44am"
```
Or actually run only on Jan 1:
```typescript
cron.schedule("44 1 1 1 *", ...) // runs at 1:44am on January 1st
```
