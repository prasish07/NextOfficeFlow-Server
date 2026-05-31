/**
 * Strongly-typed role union — replaces loose string comparisons everywhere.
 * Usage:
 *   import { UserRole, ROLES } from "@/types/roles";
 *   authorizePermission(ROLES.ADMIN, ROLES.HR)
 */

export type UserRole =
	| "admin"
	| "HR"
	| "employee"
	| "project manager";

/** Typed constants — avoids typos in string literals */
export const ROLES = {
	ADMIN: "admin" as const,
	HR: "HR" as const,
	EMPLOYEE: "employee" as const,
	PROJECT_MANAGER: "project manager" as const,
} satisfies Record<string, UserRole>;

export const ALL_ROLES: UserRole[] = Object.values(ROLES);
