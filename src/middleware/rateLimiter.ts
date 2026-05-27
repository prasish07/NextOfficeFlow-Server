import rateLimit from "express-rate-limit";

/**
 * Rate limiter for general auth endpoints (login, register).
 * 10 requests per 15 minutes per IP.
 */
export const authLimiter = rateLimit({
	windowMs: 15 * 60 * 1000, // 15 minutes
	max: 10,
	standardHeaders: true,
	legacyHeaders: false,
	message: {
		message: "Too many requests from this IP, please try again after 15 minutes",
	},
});

/**
 * Strict limiter for PIN verification (email verify + password reset).
 * 5 attempts per 5 minutes per IP.
 */
export const pinLimiter = rateLimit({
	windowMs: 5 * 60 * 1000, // 5 minutes
	max: 5,
	standardHeaders: true,
	legacyHeaders: false,
	message: {
		message: "Too many PIN attempts, please try again after 5 minutes",
	},
});
