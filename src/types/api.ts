/**
 * Shared response / pagination types for the API.
 */

export interface ApiResponse<T = unknown> {
	message: string;
	data?: T;
}

export interface PaginatedResponse<T = unknown> extends ApiResponse<T[]> {
	pagination: {
		page: number;
		limit: number;
		total: number;
		pages: number;
	};
}

export type RequestStatus = "pending" | "approved" | "rejected";
export type RequestType = "leave" | "allowance" | "overtime" | "attendance";
export type AttendanceStatus = "present" | "absent";
export type CheckStatus = "onTime" | "late" | "early";
export type ProjectStatus =
	| "To-Do"
	| "in-progress"
	| "completed"
	| "cancelled"
	| "overdue";
export type TicketStatus =
	| "To Do"
	| "In Progress"
	| "Done"
	| "Overdue"
	| "Cancelled";
export type TicketPriority = "Low" | "Medium" | "High" | "Critical";
export type TicketType = "Bug" | "Feature" | "Task" | "Improvement";
export type NotificationType =
	| "employee"
	| "project"
	| "ticket"
	| "attendance"
	| "request"
	| "announcement"
	| "system";
