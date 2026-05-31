# Security Issues — NextOfficeFlow Main Server

---

## SEC-001: Default employee password is predictable
**Status:** [PENDING]
**File:** `src/controllers/employee.controller.ts:80`
**Severity:** 🔴 Critical

### What Was Bad
When HR creates a new employee, their password is automatically set to `FirstName@123`.
This means anyone who knows an employee's first name can guess their password.

```typescript
// ❌ Current code
const splitName = name.split(" ");
const firstName = splitName[0];
const password = `${firstName}@123`;
```

### How To Fix
Generate a cryptographically random password and email it to the new employee:
```typescript
import crypto from "crypto";

const tempPassword = crypto.randomBytes(10).toString("hex"); // e.g., "a3f7c9d2e1b4"
const encryptedPassword = await hashPassword(tempPassword);

// Email the temp password to employee
sentEmail(email, `Your temporary password is: ${tempPassword}`, "Your NextOfficeFlow Credentials");
```

### Why It Matters
Attackers who know an employee's name can immediately access their account without
any breach. First-time login doesn't require changing the password immediately either —
it only prompts after the email verification step.

---

## SEC-002: Synchronous bcrypt hashing blocks the event loop
**Status:** [PENDING]
**File:** `src/utils/auth.helper.ts:52-55`
**Severity:** 🔴 Critical

### What Was Bad
```typescript
// ❌ Sync operations block Node.js event loop during every login/register
export const hashPassword = (password: string) => {
  const salt = bcrypt.genSaltSync(10);
  const hash = bcrypt.hashSync(password, salt);
  return hash;
};
```
bcrypt with rounds=10 takes ~100ms of CPU. Since it's synchronous, Node can't process
ANY other requests during that time.

### How To Fix
```typescript
// ✅ Async — Node.js keeps handling other requests while bcrypt works
export const hashPassword = async (password: string): Promise<string> => {
  return await bcrypt.hash(password, 10);
};
```
All callers (`createEmployee`, `register`, `resetPassword`, `changePassword`) must be
updated to `await hashPassword(password)`.

### Why It Matters
Under any load (multiple concurrent logins), the server becomes temporarily unresponsive.

---

## SEC-003: Cookie domain hardcoded to production URL
**Status:** [PENDING]
**File:** `src/utils/auth.helper.ts:46`
**Severity:** 🟡 Medium

### What Was Bad
```typescript
// ❌ Hardcoded — breaks if domain ever changes or for staging environments
domain: isProduction ? "nextofficeflow.onrender.com" : "localhost",
```

### How To Fix
```typescript
// ✅ Read from env var
domain: isProduction ? process.env.COOKIE_DOMAIN : "localhost",
```
Add `COOKIE_DOMAIN=nextofficeflow.onrender.com` to `.env` / production env.

---

## SEC-004: `lockUser()` is an empty unimplemented stub
**Status:** [PENDING]
**File:** `src/middleware/auth.middleware.ts:63`
**Severity:** 🟡 Medium

### What Was Bad
```typescript
// ❌ This does nothing — dangerous placeholder that was never built
export const lockUser = () => {};
```
This function is exported but never called anywhere. It was likely intended to lock
accounts after failed login attempts, which is a key security feature.

### How To Fix
Either implement it (track failed attempts in User model, lock after N failures)
or remove the export to avoid confusion:
```typescript
// Option A: Remove it entirely
// Option B: Implement basic lockout
export const lockUser = async (userId: string) => {
  await User.findByIdAndUpdate(userId, { locked: true, lockedAt: new Date() });
};
```

---

## SEC-005: `/employee` GET endpoint has no authentication
**Status:** [PENDING]
**File:** `src/routes/employee.ts:22-23`
**Severity:** 🟠 High

### What Was Bad
```typescript
// ❌ No validateToken middleware — anyone on the internet can list all employees
router.route("/employee")
  .post(validateToken, authorizePermission("HR", "admin"), createEmployee)
  .get(getAllEmployees);  // ← No token required!
```

### How To Fix
```typescript
.get(validateToken, getAllEmployees);
// Or with role restriction:
.get(validateToken, authorizePermission("HR", "admin", "project manager"), getAllEmployees);
```

### Why It Matters
Employee names, positions, salaries, departments are all exposed to unauthenticated requests.

---

## SEC-006: No rate limiting on sensitive auth routes
**Status:** [PENDING]
**File:** `src/routes/auth.ts` — all endpoints
**Severity:** 🟠 High

### What Was Bad
`/user/login`, `/user/verification` (PIN check), `/user/resetPassword/verify` have no
rate limiting. An attacker can try thousands of PIN combinations (PIN is numeric,
limited range) or passwords without restriction.

### How To Fix
```bash
npm install express-rate-limit
```

```typescript
// src/middleware/rateLimiter.ts
import rateLimit from "express-rate-limit";

export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,  // 15 minutes
  max: 10,                    // 10 attempts
  message: "Too many attempts, please try again later",
});

export const pinLimiter = rateLimit({
  windowMs: 5 * 60 * 1000,   // 5 minutes
  max: 5,                     // 5 PIN attempts
  message: "Too many PIN attempts",
});
```

Apply in routes:
```typescript
router.post("/user/login", authLimiter, login);
router.post("/user/verification", pinLimiter, singleUserVerification);
router.post("/user/resetPassword/verify", pinLimiter, verifyPin);
```

---

## SEC-007: PIN expiry is 130000ms — odd number, likely a typo
**Status:** [PENDING]
**File:** `src/controllers/auth.controller.ts:44` and `:293`
**Severity:** 🟡 Low

### What Was Bad
```typescript
// ❌ 130000ms = 2 minutes 10 seconds — seems like a typo for 300000 (5 min) or 600000 (10 min)
const expirationTime = new Date().getTime() + 130000;
```
This appears in both `login` (unverified user) and `forgetPassword`. 2m10s is very short.

### How To Fix
```typescript
const PIN_EXPIRY_MS = 10 * 60 * 1000; // 10 minutes — clear intent
const expirationTime = new Date().getTime() + PIN_EXPIRY_MS;
```
Move to a named constant in `config.ts` or `constants/`.
