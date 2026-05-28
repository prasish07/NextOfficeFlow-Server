import { z } from "zod";

export const CreateEmployeeSchema = z.object({
	name: z.string().min(2, "Name must be at least 2 characters"),
	position: z.string().min(1, "Position is required"),
	department: z.string().min(1, "Department is required"),
	email: z.string().email("Invalid email format"),
	role: z.enum(["admin", "HR", "employee", "project manager"]).default("employee"),
	salary: z.number({ coerce: true }).positive("Salary must be positive"),
	startDate: z.string().datetime({ offset: true }).or(z.string().date()),
	endDate: z.string().datetime({ offset: true }).or(z.string().date()),
	from: z.string().min(1, "From time is required"),
	to: z.string().min(1, "To time is required"),
	status: z.string().default("active"),
	team: z.string().optional(),
	manager: z.string().optional(),
	description: z.string().optional(),
	githubUsername: z.string().optional(),
	documents: z.array(z.string()).optional(),
});

export const UpdateEmployeeSchema = CreateEmployeeSchema.partial().omit({
	email: true,
});

export type CreateEmployeeInput = z.infer<typeof CreateEmployeeSchema>;
export type UpdateEmployeeInput = z.infer<typeof UpdateEmployeeSchema>;
