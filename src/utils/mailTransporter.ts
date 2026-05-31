import logger from "./logger";
import { StatusCodes } from "http-status-codes";
import customAPIErrors from "../errors/customError";
import nodemailer from "nodemailer";
import { config } from "../config/config";

interface MailerConfig {
	host: string;
	port: number;
	secure: boolean;
	auth: {
		user: string;
		pass: string;
	};
}

const mailerConfig: MailerConfig = {
	host: "smtp.gmail.com",
	port: 587,
	secure: false,
	auth: {
		user: config.email as string,
		pass: config.password as string,
	},
};

const sentEmail = async (
	email: string,
	boilerPlate: string,
	subject: string
): Promise<void> => {
	try {
		const transporter = nodemailer.createTransport(mailerConfig);
		const mailOptions = {
			from: config.email as string,
			to: email,
			subject: subject,
			html: boilerPlate,
		};
		await transporter.sendMail(mailOptions);
	} catch (error) {
		logger.error("Error sending email:", error);
		throw new customAPIErrors(
			"Error sending email",
			StatusCodes.INTERNAL_SERVER_ERROR
		);
	}
};
const sentEmailFrom = async (
	email: string,
	boilerPlate: string,
	subject: string,
	from: string
): Promise<void> => {
	try {
		const transporter = nodemailer.createTransport(mailerConfig);
		const mailOptions = {
			from: "prasishshrestha000999@gmail.com",
			to: email,
			subject: subject,
			html: boilerPlate,
		};
		await transporter.sendMail(mailOptions);
	} catch (error) {
		logger.error("Error sending email:", error);
		throw new customAPIErrors(
			"Error sending email",
			StatusCodes.INTERNAL_SERVER_ERROR
		);
	}
};

const generatePin = (): number => {
	return Math.floor(100000 + Math.random() * 900000);
};

/**
 * Reusable PIN email HTML template.
 * Eliminates the duplicate HTML strings that used to live in auth.controller.ts.
 *
 * @param pin   - The PIN to display
 * @param purpose - e.g. "verify your email" | "change your password"
 */
export const buildPinEmail = (pin: number | string, purpose: string): string => `
<div style="font-family: Arial, sans-serif; background-color: #f2f2f2; padding: 20px;">
  <h2 style="color: #333;">Hello,</h2>
  <p style="color: #333;">Please use the following PIN to ${purpose}:</p>
  <div style="display: inline-block; background-color: #3498db; color: #fff; padding: 10px 20px; border-radius: 5px; margin-bottom: 20px;">
    <h3 style="margin: 0; font-size: 24px; font-weight: bold;">${pin}</h3>
  </div>
  <p style="color: #333;">If you did not request this, please ignore this email.</p>
  <p style="color: #333;">Thank you!</p>
</div>`;

export { sentEmail, generatePin, sentEmailFrom };
