/**
 * Auth Service — all authentication business logic.
 * Controllers call this; they just handle HTTP req/res.
 */
import User from "../models/user";
import Employee from "../models/employee";
import customAPIErrors from "../errors/customError";
import { StatusCodes } from "http-status-codes";
import {
	attachCookiesToResponse,
	comparePassword,
	createToken,
	hashPassword,
} from "../utils/auth.helper";
import { generatePin, sentEmail } from "../utils/mailTransporter";
import { PIN_EXPIRY_MS } from "../constants/time";
import { buildPinEmail } from "../utils/mailTransporter";
import { Response } from "express";

export interface LoginResult {
	userId: string;
	role: string;
	verified: boolean;
	isFirstTimePasswordChange: boolean;
	token?: string;
}

export const loginService = async (
	email: string,
	password: string,
	res: Response
): Promise<LoginResult & { message: string }> => {
	const user = await User.findOne({ email });

	if (!user) {
		throw new customAPIErrors("Invalid credentials", StatusCodes.UNAUTHORIZED);
	}

	const isMatch = await comparePassword(password, user.password);
	if (!isMatch) {
		throw new customAPIErrors("Invalid credentials", StatusCodes.UNAUTHORIZED);
	}

	// Email not verified — send a new PIN
	if (!user.verified) {
		const pin = generatePin();
		const expirationTime = new Date().getTime() + PIN_EXPIRY_MS;

		await User.findOneAndUpdate(
			{ email },
			{ $set: { verificationPin: pin.toString(), verificationPinExpires: expirationTime } },
			{ new: true, runValidators: true }
		);

		sentEmail(email, buildPinEmail(pin, "verify your email"), "Email verification");

		return {
			message: "Please verify your email address",
			verified: false,
			userId: String(user._id),
			role: user.role,
			isFirstTimePasswordChange: user.isFirstTimePasswordChange,
		};
	}

	// First-time password change required
	if (!user.isFirstTimePasswordChange) {
		return {
			message: "Please change your password",
			verified: true,
			userId: String(user._id),
			role: user.role,
			isFirstTimePasswordChange: user.isFirstTimePasswordChange,
		};
	}

	// Successful login
	const tokenPayload = { userId: String(user._id), role: user.role };
	const token = createToken(tokenPayload);
	attachCookiesToResponse(res, tokenPayload);

	return {
		message: "Login successful",
		userId: String(user._id),
		role: user.role,
		verified: user.verified,
		isFirstTimePasswordChange: user.isFirstTimePasswordChange,
		token,
	};
};

export const getUserInfoService = async (userId: string) => {
	const details = await User.findById(userId);
	if (!details) {
		throw new customAPIErrors("User not found", StatusCodes.BAD_REQUEST);
	}

	const employeeDetails = await Employee.findOne({ userId });

	return {
		...details.toObject(),
		employeeName: employeeDetails?.name,
		employeePic: employeeDetails?.profilePicture,
		employeePosition: employeeDetails?.position,
		employeeId: employeeDetails?._id,
	};
};

export const verifyPinService = async (
	id: string,
	pin: string,
	markVerified = true
) => {
	const user = await User.findById(id);
	if (!user) throw new customAPIErrors("User not found", StatusCodes.BAD_REQUEST);

	if (user.verificationPin !== pin) {
		throw new customAPIErrors("Invalid PIN", StatusCodes.BAD_REQUEST);
	}
	if (user.verificationPinExpires < new Date()) {
		throw new customAPIErrors("PIN expired", StatusCodes.BAD_REQUEST);
	}

	if (markVerified) {
		await User.findByIdAndUpdate(id, { $set: { verified: true } });
	}

	return { userId: String(user._id), role: user.role };
};

export const changePasswordService = async (
	userId: string,
	currentPassword: string,
	newPassword: string
) => {
	const user = await User.findById(userId);
	if (!user) throw new customAPIErrors("Invalid credentials", StatusCodes.UNAUTHORIZED);

	const isMatch = await comparePassword(currentPassword, user.password);
	if (!isMatch) throw new customAPIErrors("Old password is wrong", StatusCodes.UNAUTHORIZED);

	user.password = await hashPassword(newPassword);
	await user.save();
};

export const resetPasswordService = async (id: string, password: string) => {
	const user = await User.findById(id);
	if (!user) throw new customAPIErrors("User not found", StatusCodes.BAD_REQUEST);

	const isSame = await comparePassword(password, user.password);
	if (isSame) {
		throw new customAPIErrors(
			"New password must differ from old password",
			StatusCodes.BAD_REQUEST
		);
	}

	user.password = await hashPassword(password);
	user.isFirstTimePasswordChange = true;
	await user.save();
};

export const sendPasswordResetPinService = async (email: string) => {
	const user = await User.findOne({ email });
	if (!user) throw new customAPIErrors("User not found", StatusCodes.BAD_REQUEST);

	const pin = generatePin();
	const expirationTime = new Date().getTime() + PIN_EXPIRY_MS;

	await User.findOneAndUpdate(
		{ email },
		{ $set: { verificationPin: pin.toString(), verificationPinExpires: expirationTime } },
		{ new: true, runValidators: true }
	);

	sentEmail(
		email,
		buildPinEmail(pin, "change your password"),
		"Password reset request"
	);

	return { userId: String(user._id), role: user.role };
};
