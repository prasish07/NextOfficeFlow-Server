import { z } from "zod";

export const CreateTicketSchema = z.object({
	title: z.string().min(1, "Title is required"),
	dueDate: z.string().min(1, "Due date is required"),
	estimatedTime: z
		.number({ coerce: true })
		.min(0, "Estimated time cannot be negative"),
	type: z.enum(["Bug", "Feature", "Task", "Improvement"]).optional(),
	description: z.string().optional(),
	priority: z.enum(["Low", "Medium", "High", "Critical"]).optional(),
	assigneeId: z.string().optional().nullable(),
	linkedProject: z.string().optional().nullable(),
	attachments: z.array(z.string()).optional(),
});

export const UpdateTicketSchema = CreateTicketSchema.partial().extend({
	status: z
		.enum(["To Do", "In Progress", "Done", "Overdue", "Cancelled"])
		.optional(),
	spentTime: z.string().optional(),
	comment: z.string().optional(),
	isUpdateStatus: z.boolean().optional(),
	isAssigneeUser: z.boolean().optional(),
});

export const GradeTicketSchema = z.object({
	grading: z.number().min(0, "Grade cannot be negative").max(10, "Grade max is 10"),
});

export type CreateTicketInput = z.infer<typeof CreateTicketSchema>;
export type UpdateTicketInput = z.infer<typeof UpdateTicketSchema>;
