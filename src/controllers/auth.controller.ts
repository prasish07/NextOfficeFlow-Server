/**
 * Auth Controller — thin layer, delegates to auth.service.ts.
 * Only handles HTTP req/res; business logic lives in the service.
 */
import { Request, Response } from "express";
import { StatusCodes } from "http-status-codes";
import { CustomerRequestInterface } from "../middleware/auth.middleware";
import axios from "axios";
import { createToken } from "../utils/auth.helper";
import User from "../models/user";
import customAPIErrors from "../errors/customError";
import {
	loginService,
	getUserInfoService,
	verifyPinService,
	changePasswordService,
	resetPasswordService,
	sendPasswordResetPinService,
} from "../services/auth.service";
import { sendSuccess } from "../utils/response";

export const login = async (req: Request, res: Response): Promise<void> => {
	const { email, password } = req.body;
	const result = await loginService(email, password, res);
	res.status(StatusCodes.OK).json(result);
};

export const signOut = async (req: Request, res: Response): Promise<void> => {
	res.clearCookie("token");
	res.status(StatusCodes.OK).json({ message: "Logout successful" });
};

export const register = async (req: Request, res: Response): Promise<void> => {
	const { email, password, role } = req.body;
	const userExists = await User.findOne({ email });
	if (userExists) {
		throw new customAPIErrors("User already exists with this email", StatusCodes.BAD_REQUEST);
	}
	const { hashPassword } = await import("../utils/auth.helper");
	const encryptedPassword = await hashPassword(password);
	await User.create({ email, password: encryptedPassword, role });
	res.status(StatusCodes.CREATED).json({ message: "User created successfully" });
};

export const googleOauthHandler = async (req: Request, res: Response): Promise<void> => {
	const { tokens } = req.body;
	const response = await axios.get(`https://oauth2.googleapis.com/tokeninfo?access_token=${tokens}`);
	const email = response.data.email;
	const user = await User.findOneAndUpdate({ email }, { $set: { verified: true } });
	if (!user) {
		throw new customAPIErrors("No account with this email. Please contact support", StatusCodes.UNAUTHORIZED);
	}
	const tokenPayload = { userId: String(user._id), role: user.role };
	const token = createToken(tokenPayload);
	res.json({ ...tokenPayload, token, message: "Login successful" });
};

export const getUserInfo = async (req: Request, res: Response): Promise<void> => {
	const user = (req as CustomerRequestInterface).user;
	const response = await getUserInfoService(user.userId);
	sendSuccess(res, response, "User found");
};

export const singleUserVerification = async (req: Request, res: Response): Promise<void> => {
	const { pin, id } = req.body;
	const result = await verifyPinService(id, pin, true);
	res.status(StatusCodes.OK).json({ message: "Email verified. Please change your password first", ...result });
};

export const changePassword = async (req: Request, res: Response): Promise<void> => {
	const { password, newPassword } = req.body;
	const { userId } = (req as CustomerRequestInterface).user;
	await changePasswordService(userId, password, newPassword);
	res.status(StatusCodes.OK).json({ message: "Password changed successfully" });
};

export const forgetPassword = async (req: Request, res: Response): Promise<void> => {
	const { email } = req.body;
	const result = await sendPasswordResetPinService(email);
	res.status(StatusCodes.OK).json({ message: "PIN sent. Check your email", ...result });
};

export const verifyPin = async (req: Request, res: Response): Promise<void> => {
	const { pin, id } = req.body;
	const result = await verifyPinService(id, pin, false);
	res.status(StatusCodes.OK).json({ message: "PIN verified", ...result });
};

export const resetPassword = async (req: Request, res: Response): Promise<void> => {
	const { id, password } = req.body;
	await resetPasswordService(id, password);
	res.status(StatusCodes.OK).json({ message: "Password changed successfully" });
};
