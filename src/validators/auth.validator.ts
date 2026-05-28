import { z } from "zod";

export const LoginSchema = z.object({
	email: z.string().email("Invalid email format"),
	password: z.string().min(1, "Password is required"),
});

export const RegisterSchema = z.object({
	email: z.string().email("Invalid email format"),
	password: z.string().min(8, "Password must be at least 8 characters"),
	role: z
		.enum(["admin", "HR", "employee", "project manager"])
		.default("employee"),
});

export const ChangePasswordSchema = z
	.object({
		password: z.string().min(1, "Current password is required"),
		newPassword: z
			.string()
			.min(8, "New password must be at least 8 characters"),
	})
	.refine((data) => data.password !== data.newPassword, {
		message: "New password must differ from current password",
		path: ["newPassword"],
	});

export const ResetPasswordSchema = z.object({
	id: z.string().min(1, "User ID is required"),
	password: z.string().min(8, "Password must be at least 8 characters"),
});

export const VerifyPinSchema = z.object({
	id: z.string().min(1, "User ID is required"),
	pin: z.string().min(1, "PIN is required"),
});

export const ForgetPasswordSchema = z.object({
	email: z.string().email("Invalid email format"),
});

export type LoginInput = z.infer<typeof LoginSchema>;
export type RegisterInput = z.infer<typeof RegisterSchema>;
export type ChangePasswordInput = z.infer<typeof ChangePasswordSchema>;
