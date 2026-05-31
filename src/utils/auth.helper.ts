import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import { config } from "../config/config";
import { Response } from "express";

export interface tokenProps {
	userId: string;
	role: string;
}

export const createToken = ({ userId, role }: tokenProps): string => {
	const secret = config.jwt.secret as string;
	const token = jwt.sign({ userId, role }, secret, {
		expiresIn: "1d",
	});
	return token;
};

export const verifyToken = (token: string) => {
	const secret = config.jwt.secret as string;
	const decoded = jwt.verify(token, secret);
	return decoded;
};

export const comparePassword = async (
	password: string,
	passwordBcrypt: string
): Promise<boolean> => {
	return bcrypt.compare(password, passwordBcrypt);
};

export const attachCookiesToResponse = (
	res: Response,
	tokenPayload: tokenProps
): void => {
	const token = createToken(tokenPayload);
	const isProduction = config.isProduction;

	const cookieDomain = config.cookieDomain || "localhost";

	const options = {
		expires: new Date(Date.now() + 24 * 60 * 60 * 1000), // 1 day
		httpOnly: true,
		secure: isProduction,
		signed: true,
		domain: cookieDomain,
		path: "/",
	};
	res.cookie("token", token, options);
};

/**
 * Async bcrypt hash — does NOT block the event loop.
 * All callers must await this function.
 */
export const hashPassword = async (password: string): Promise<string> => {
	return bcrypt.hash(password, 10);
};

/**
 * Generate a cryptographically random temporary password.
 * Format: 8 random hex chars + "@" + 4 random digits
 * e.g. "a3f7c9d2@4821"
 */
export const generateTempPassword = (): string => {
	const crypto = require("crypto");
	const hex = crypto.randomBytes(4).toString("hex"); // 8 chars
	const digits = Math.floor(1000 + Math.random() * 9000); // 4 digits
	return `${hex}@${digits}`;
};
