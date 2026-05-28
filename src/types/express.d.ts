/**
 * Augment Express Request so req.user is available throughout
 * without casting to CustomerRequestInterface every time.
 */
import { UserRole } from "./roles";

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
