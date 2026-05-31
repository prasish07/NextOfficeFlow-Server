# Bugs — NextOfficeFlow Main Server

---

## BUG-001: `forEach(async)` in cron jobs — errors silently swallowed
**Status:** [PENDING]
**Files:** Multiple cron-called functions
**Severity:** 🔴 Critical

### What Was Bad
`Array.forEach` does **not** await async callbacks. Each async function fires but
the cron job doesn't wait for any of them and any thrown errors are lost.

```typescript
// ❌ forEach ignores the returned Promises — DB writes may never happen
employees.forEach(async (employee) => {
  await createNotificationByRole({ ... });       // might not execute
  await Project.findByIdAndUpdate(project._id, { status: "overdue" });  // might not execute
});
```

Affected functions:
- `notifyAdminAndHRAboutEmployeeEndDates` — `src/controllers/employee.controller.ts:439`
- `autoNotifyPMAdminAndAssigneeEmployeeAboutDueProject` — `src/controllers/project.controller.ts:509`
- `autoNotifyPMAdminAndAssigneeEmployeeAboutDueProjectOneWeekBefore` — `src/controllers/project.controller.ts:558`
- `autoNotifyAdminAndAssigneeAboutDueTicketsOneWeekBefore` — `src/controllers/ticket.controller.ts:341`
- `autoNotifyAdminAndAssigneeAboutOverdueTickets` — `src/controllers/ticket.controller.ts:387`

Also in notification helpers:
- `createNotificationAll` — `src/utils/notification.helper.ts:18` (uses `.map()` but doesn't await)
- `createNotificationByRole` — `src/utils/notification.helper.ts:52` (uses `.map()` but doesn't await)

### How To Fix
Replace all `forEach(async)` with `await Promise.all(array.map(async () => { ... }))`:

```typescript
// ✅ Correct — waits for all, surfaces errors
await Promise.all(employees.map(async (employee) => {
  await createNotificationByRole({ ... });
  await Project.findByIdAndUpdate(project._id, { status: "overdue" });
}));
```

For notification helpers specifically:
```typescript
// ✅ notification.helper.ts
export const createNotificationByRole = async (data: NotificationProps) => {
  const { message, link, type, role } = data;
  const users = await User.find({ role });

  await Promise.all(users.map(async (user) => {
    const notification = new Notification({ userId: user._id, message, link, type, createdAt: new Date() });
    await notification.save();  // ← must await!
  }));
};
```

### Why It Matters
- Overdue status updates on projects/tickets may never happen
- Notifications may never be saved
- Errors are invisible — no log, no crash, no indication anything failed

---

## BUG-002: `notification.save()` not awaited in notification helpers
**Status:** [PENDING]
**File:** `src/utils/notification.helper.ts:27, 43, 58`
**Severity:** 🔴 Critical

### What Was Bad
```typescript
// ❌ save() is a Promise — without await, the DB write may fail silently
export const createNotification = async (data: NotificationProps) => {
  const notification = new Notification({ ... });
  notification.save();  // ← missing await!
};
```

### How To Fix
```typescript
// ✅
await notification.save();
```

---

## BUG-003: Wrong error message — "Project not found" used for Tickets
**Status:** [PENDING]
**File:** `src/controllers/ticket.controller.ts:128, 151, 170, 252`
**Severity:** 🟠 High (misleading errors confuse debugging)

### What Was Bad
```typescript
// ❌ Copy-paste error — this is the Ticket controller, not Project
if (!ticket) {
  throw new customAPIErrors("Project not found", StatusCodes.NOT_FOUND);
}
```

### How To Fix
```typescript
// ✅
throw new customAPIErrors("Ticket not found", StatusCodes.NOT_FOUND);
```

---

## BUG-004: `updateUser` result unused in `changePassword`
**Status:** [PENDING]
**File:** `src/controllers/auth.controller.ts:261-268`
**Severity:** 🟡 Low

### What Was Bad
```typescript
// ❌ Variable declared but never used after this — wasted query result
const updateUser = await User.findOneAndUpdate(
  { _id: userId },
  { $set: { password: EncryptedPassword } }
);

if (!updateUser) {
  throw new customAPIErrors("User not found", StatusCodes.BAD_REQUEST);
}
```
The result is assigned to `updateUser` but never read.

### How To Fix
```typescript
// ✅ Use the model instance already in scope
user.password = EncryptedPassword;
await user.save();
```
Or if keeping `findOneAndUpdate`, the result check is still valid — just remove the named variable:
```typescript
const updated = await User.findOneAndUpdate(...);
if (!updated) throw new customAPIErrors("User not found", ...);
```

---

## BUG-005: `removeRequest` result unused in `deleteRequest`
**Status:** [PENDING]
**File:** `src/controllers/request.controller.ts:413`
**Severity:** 🟡 Low

### What Was Bad
```typescript
// ❌ Result is never used or checked
const removeRequest = await Requests.findByIdAndDelete(requestId);
// should check: if (!removeRequest) throw error
```

### How To Fix
```typescript
const removed = await Requests.findByIdAndDelete(requestId);
if (!removed) {
  throw new customAPIErrors("Request not found during deletion", StatusCodes.NOT_FOUND);
}
```

---

## BUG-006: `comments` and `attachments` unused in `deleteProject`
**Status:** [PENDING]
**File:** `src/controllers/project.controller.ts:217-218`
**Severity:** 🟡 Low

### What Was Bad
```typescript
// ❌ Assigned but never referenced
const comments = await Comment.deleteMany({ projectId });
const attachments = await Attachment.deleteMany({ projectId });
```

### How To Fix
Either use them (e.g., log the count) or simply remove the variable names:
```typescript
// ✅ If you don't need the result, just call it
await Comment.deleteMany({ projectId });
await Attachment.deleteMany({ projectId });
```

---

## BUG-007: `Attendance.find()` called twice in `getAllTimeAttendance`
**Status:** [PENDING]
**File:** `src/controllers/attendance.controller.ts:260-262`
**Severity:** 🟡 Low

### What Was Bad
```typescript
// ❌ totalAttendance is fetched but NEVER USED anywhere in the function
const totalAttendance = await Attendance.find();
const allTimeAttendance = await Attendance.find(filter).sort({ date: -1 });
```
`totalAttendance` is a full collection scan that serves no purpose.

### How To Fix
```typescript
// ✅ Remove the unused query entirely
const allTimeAttendance = await Attendance.find(filter).sort({ date: -1 });
```

---

## BUG-008: Deprecated `findByIdAndRemove` used in 3 controllers
**Status:** [PENDING]
**Files:**
- `src/controllers/employee.controller.ts:216` — `Employee.findByIdAndRemove`
- `src/controllers/project.controller.ts:208` — `Project.findByIdAndRemove`
- `src/controllers/ticket.controller.ts:250` — `Ticket.findByIdAndRemove`
**Severity:** 🟠 High (Mongoose 7+ deprecated this)

### What Was Bad
`findByIdAndRemove` was deprecated in Mongoose 6 and removed in Mongoose 8.

### How To Fix
```typescript
// ✅ Use findByIdAndDelete instead
const employee = await Employee.findByIdAndDelete(employeeId);
const project = await Project.findByIdAndDelete(projectId);
const ticket = await Ticket.findByIdAndDelete(ticketId);
```

---

## BUG-009: `._doc` spread uses Mongoose internal API
**Status:** [PENDING]
**File:** `src/controllers/auth.controller.ts:177`
**Severity:** 🟡 Medium

### What Was Bad
```typescript
// ❌ _doc is an internal Mongoose implementation detail — not public API
const response = {
  ...details._doc,
  employeeName: employeeDetails?.name,
  ...
};
```

### How To Fix
```typescript
// ✅ Use toObject() — the correct public API
const response = {
  ...details.toObject(),
  employeeName: employeeDetails?.name,
  employeePic: employeeDetails?.profilePicture,
  employeePosition: employeeDetails?.position,
  employeeId: employeeDetails?._id,
};
```
