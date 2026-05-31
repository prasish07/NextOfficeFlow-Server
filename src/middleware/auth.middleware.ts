import { Request, Response, NextFunction } from "express";
import customAPIErrors from "../errors/customError";
import { StatusCodes } from "http-status-codes";
import { verifyToken } from "../utils/auth.helper";
import type { UserRole } from "../types/roles";

export interface UserProps {
	userId: string;
	role: UserRole;
	iat: number;
	exp: number;
	token?: string; // forwarded JWT for inter-service calls
}

/** @deprecated use UserProps */
export type userProps = UserProps;

export interface CustomerRequestInterface extends Request {
	user: UserProps;
}

export const validateToken = async (
	req: Request,
	res: Response,
	next: NextFunction
) => {
	const rawToken =
		req.signedCookies.token || req.headers.authorization?.split(" ")[1];

	if (!rawToken) {
		return next(
			new customAPIErrors("Please login to access this route", StatusCodes.UNAUTHORIZED)
		);
	}
	try {
		const payload = verifyToken(rawToken) as UserProps;
		// Forward the raw token so inter-service calls can re-use it
		(req as CustomerRequestInterface).user = { ...payload, token: rawToken };
		next();
	} catch (error: any) {
		if (error.name === "TokenExpiredError") {
			return next(new customAPIErrors("Token has expired", StatusCodes.UNAUTHORIZED));
		}
		return next(new customAPIErrors("Invalid token", StatusCodes.UNAUTHORIZED));
	}
};

export const authorizePermission = (...roles: string[]) => {
	return (req: Request, res: Response, next: NextFunction) => {
		const user = (req as CustomerRequestInterface).user;
		if (!roles.includes(user.role)) {
			return next(
				new customAPIErrors(
					"You do not have permission to access this route",
					StatusCodes.FORBIDDEN
				)
			);
		}
		next();
	};
};
