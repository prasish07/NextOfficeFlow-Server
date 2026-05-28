/**
 * Standardised API response helpers.
 *
 * Every endpoint MUST use one of these instead of calling res.json() directly.
 * This ensures a consistent shape across all routes:
 *   { message, data? }       — success
 *   { message, errors? }     — error (handled by errorHandler middleware)
 *
 * Usage:
 *   return sendSuccess(res, employee, "Employee created", StatusCodes.CREATED);
 *   return sendSuccess(res, { projects, pagination }, "Projects found");
 */
import { Response } from "express";
import { StatusCodes } from "http-status-codes";

export const sendSuccess = <T>(
	res: Response,
	data: T,
	message = "Success",
	statusCode: number = StatusCodes.OK
): Response => {
	return res.status(statusCode).json({ message, data });
};

export const sendCreated = <T>(
	res: Response,
	data: T,
	message = "Created successfully"
): Response => {
	return res.status(StatusCodes.CREATED).json({ message, data });
};

export const sendNoContent = (res: Response): Response => {
	return res.status(StatusCodes.NO_CONTENT).send();
};
