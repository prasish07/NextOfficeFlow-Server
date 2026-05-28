import { z } from "zod";

const baseRequestSchema = z.object({
	requestType: z.enum(["leave", "allowance", "overtime", "attendance"]),
});

export const CreateLeaveRequestSchema = baseRequestSchema.extend({
	requestType: z.literal("leave"),
	type: z.string().min(1, "Leave type is required"),
	startDate: z.string().min(1, "Start date is required"),
	endDate: z.string().min(1, "End date is required"),
	reason: z.string().min(1, "Reason is required"),
	requestedTo: z.string().optional(),
});

export const CreateAllowanceRequestSchema = baseRequestSchema.extend({
	requestType: z.literal("allowance"),
	amount: z.number({ coerce: true }).positive("Amount must be positive"),
	reason: z.string().min(1, "Reason is required"),
});

export const CreateOvertimeRequestSchema = baseRequestSchema.extend({
	requestType: z.literal("overtime"),
	date: z.string().min(1, "Date is required"),
	startTime: z.string().min(1, "Start time is required"),
	endTime: z.string().min(1, "End time is required"),
	reason: z.string().min(1, "Reason is required"),
	requestedTo: z.string().optional(),
});

export const CreateAttendanceRequestSchema = baseRequestSchema.extend({
	requestType: z.literal("attendance"),
	date: z.string().min(1, "Date is required"),
	reason: z.string().min(1, "Reason is required"),
});

// Discriminated union — validates based on requestType
export const CreateRequestSchema = z.discriminatedUnion("requestType", [
	CreateLeaveRequestSchema,
	CreateAllowanceRequestSchema,
	CreateOvertimeRequestSchema,
	CreateAttendanceRequestSchema,
]);

export const UpdateRequestSchema = z.object({
	status: z.enum(["pending", "approved", "rejected"]).optional(),
	pmStatus: z.enum(["pending", "approved", "rejected"]).optional(),
});

export type CreateRequestInput = z.infer<typeof CreateRequestSchema>;
