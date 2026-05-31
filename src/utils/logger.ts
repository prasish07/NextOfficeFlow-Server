/**
 * Structured logger using Winston.
 * Replaces console.log/error throughout the application.
 *
 * Usage:
 *   import logger from "@/utils/logger";
 *   logger.info("Server started", { port: 5002 });
 *   logger.error("DB connection failed", { error });
 *   logger.warn("Rate limit hit", { ip, route });
 *   logger.debug("Query executed", { query, duration });
 */
import winston from "winston";
import { config } from "../config/config";

const { combine, timestamp, colorize, printf, json } = winston.format;

// Human-readable format for development
const devFormat = printf(({ level, message, timestamp: ts, ...meta }) => {
	const metaStr = Object.keys(meta).length
		? ` ${JSON.stringify(meta, null, 0)}`
		: "";
	return `${ts} [${level}]: ${message}${metaStr}`;
});

const logger = winston.createLogger({
	level: config.isProduction ? "info" : "debug",
	format: config.isProduction
		? combine(timestamp(), json())                              // JSON in prod — easy to parse by log aggregators
		: combine(timestamp({ format: "HH:mm:ss" }), colorize(), devFormat), // Readable in dev
	transports: [
		new winston.transports.Console(),
		// Add file transport in production:
		// new winston.transports.File({ filename: "logs/error.log", level: "error" }),
		// new winston.transports.File({ filename: "logs/combined.log" }),
	],
});

export default logger;
