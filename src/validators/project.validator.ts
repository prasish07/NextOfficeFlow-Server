import { z } from "zod";

export const CreateProjectSchema = z.object({
	title: z.string().min(1, "Title is required"),
	description: z.string().min(1, "Description is required"),
	startDate: z.string().min(1, "Start date is required"),
	endDate: z.string().min(1, "End date is required"),
	progress: z.number({ coerce: true }).min(0, "Progress cannot be negative").max(100),
	estimatedTime: z.number({ coerce: true }).min(0, "Estimated time cannot be negative"),
	assigneeId: z.array(z.string()).optional(),
	status: z.enum(["To-Do", "in-progress", "completed", "cancelled", "overdue"]).optional(),
});

export const UpdateProjectSchema = CreateProjectSchema.partial();

export const LinkGitHubSchema = z.object({
	githubRepo: z.string().min(1, "GitHub repo name is required"),
});

export const AddAssigneeSchema = z.object({
	assigneeIds: z.array(z.string()).min(1, "At least one assignee is required"),
});

export type CreateProjectInput = z.infer<typeof CreateProjectSchema>;
export type UpdateProjectInput = z.infer<typeof UpdateProjectSchema>;
