/**
 * Zod request validation middleware.
 *
 * Usage in routes:
 *   import { validate } from "@/middleware/validate";
 *   import { LoginSchema } from "@/validators/auth.validator";
 *
 *   router.post("/login", validate(LoginSchema), login);
 *
 * The middleware validates req.body against the schema.
 * On failure it returns 400 with a structured error list.
 */
import { Request, Response, NextFunction } from "express";
import { ZodSchema, ZodError } from "zod";
import { StatusCodes } from "http-status-codes";

export const validate =
	(schema: ZodSchema) =>
	(req: Request, res: Response, next: NextFunction): void => {
		const result = schema.safeParse(req.body);

		if (!result.success) {
			const errors = (result.error as ZodError).errors.map((e) => ({
				field: e.path.join("."),
				message: e.message,
			}));

			res.status(StatusCodes.BAD_REQUEST).json({
				message: "Validation failed",
				errors,
			});
			return;
		}

		// Replace req.body with the parsed (and coerced) data
		req.body = result.data;
		next();
	};

/** Validate query params instead of body */
export const validateQuery =
	(schema: ZodSchema) =>
	(req: Request, res: Response, next: NextFunction): void => {
		const result = schema.safeParse(req.query);

		if (!result.success) {
			const errors = (result.error as ZodError).errors.map((e) => ({
				field: e.path.join("."),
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
