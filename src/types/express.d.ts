/**
 * Augment Express Request so req.user is available without casting.
 * This matches the shape set in auth.middleware.ts validateToken.
 */
import type { UserRole } from "./roles";

declare global {
	namespace Express {
		interface Request {
			user?: {
				userId: string;
				role: UserRole;
				iat: number;
				exp: number;
				token?: string;
			};
		}
	}
}

export {};
