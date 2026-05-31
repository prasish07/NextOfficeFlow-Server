import { Router, Request, Response } from "express";
import { authorizePermission, validateToken } from "../middleware/auth.middleware";
import { validate } from "../middleware/validate";
import { CreateTicketSchema, UpdateTicketSchema } from "../validators/ticket.validator";
import {
	createTicket,
	updateTicket,
	deleteTicket,
	getOneTicket,
	getTickets,
	RemoveTickets,
} from "../controllers/ticket.controller";

const router = Router();

router
	.route("/ticket")
	.post(
		validateToken,
		authorizePermission("project manager", "admin"),
		validate(CreateTicketSchema),
		createTicket
	)
	.get(
		validateToken,
		authorizePermission("project manager", "admin", "employee"),
		getTickets
	);

router
	.route("/ticket/removeMany")
	.post(
		validateToken,
		authorizePermission("project manager", "admin"),
		RemoveTickets
	);

router
	.route("/ticket/:ticketId")
	.get(
		validateToken,
		authorizePermission("employee", "admin", "project manager"),
		getOneTicket
	)
	.patch(
		validateToken,
		authorizePermission("employee", "admin", "project manager"),
		updateTicket
	)
	.delete(
		validateToken,
		authorizePermission("project manager", "admin"),
		deleteTicket
	);

export default router;
