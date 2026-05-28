/**
 * Zod request validation middleware.
 */
import { Request, Response, NextFunction } from "express";
import { ZodSchema } from "zod";
import { StatusCodes } from "http-status-codes";

export const validate =
	(schema: ZodSchema) =>
	(req: Request, res: Response, next: NextFunction): void => {
		const result = schema.safeParse(req.body);

		if (!result.success) {
			// Zod v4 uses .issues, v3 uses .errors — support both
			const issues = (result.error as any).issues ?? (result.error as any).errors ?? [];
			const errors = issues.map((e: any) => ({
				field: (e.path ?? []).join("."),
				message: e.message,
			}));

			res.status(StatusCodes.BAD_REQUEST).json({
				message: "Validation failed",
				errors,
			});
			return;
		}

		req.body = result.data;
		next();
	};

export const validateQuery =
	(schema: ZodSchema) =>
	(req: Request, res: Response, next: NextFunction): void => {
		const result = schema.safeParse(req.query);

		if (!result.success) {
			const issues = (result.error as any).issues ?? (result.error as any).errors ?? [];
			const errors = issues.map((e: any) => ({
				field: (e.path ?? []).join("."),
				message: e.message,
			}));

			res.status(StatusCodes.BAD_REQUEST).json({
				message: "Query validation failed",
				errors,
			});
			return;
		}

		req.query = result.data as any;
		next();
	};
