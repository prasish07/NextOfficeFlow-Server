/**
 * Employee Service — business logic for employee management.
 */
import Employee, { LeaveDetail } from "../models/employee";
import User from "../models/user";
import customAPIErrors from "../errors/customError";
import { StatusCodes } from "http-status-codes";
import { hashPassword, generateTempPassword } from "../utils/auth.helper";
import { createNotification, createNotificationByRole } from "../utils/notification.helper";
import { sentEmail } from "../utils/mailTransporter";
import { config } from "../config/config";
import type { UserRole } from "../types/roles";

export const createLeaveDetailsForUser = async (userId: string): Promise<void> => {
	const leaveDetail = new LeaveDetail({
		userId,
		totalPaidLeaveTaken: 0,
		availableLeaves: config.leaveDetails.availableLeaves,
		leavesTaken: 0,
		totalUnpaidLeaveTaken: 0,
		year: new Date().getFullYear(),
	});
	await leaveDetail.save();
};

export const createEmployeeService = async (
	data: any,
	requestingUserRole: UserRole
) => {
	const { name, email, role } = data;

	if (role === "admin" && requestingUserRole !== "admin") {
		throw new customAPIErrors(
			"You are not authorized to create admin position employee",
			StatusCodes.UNAUTHORIZED
		);
	}

	const existingUser = await User.findOne({ email });
	if (existingUser) {
		throw new customAPIErrors("User with this email already exists", StatusCodes.BAD_REQUEST);
	}

	const tempPassword = generateTempPassword();
	const encryptedPassword = await hashPassword(tempPassword);

	const employee = new Employee({
		name: data.name,
		position: data.position,
		department: data.department,
		team: data.team,
		manager: data.manager,
		description: data.description,
		salary: data.salary,
		startDate: data.startDate,
		endDate: data.endDate,
		from: data.from,
		to: data.to,
		status: data.status,
		documents: data.documents,
	});
	await employee.save();

	const userEmployee = new User({ email, password: encryptedPassword, role });
	await userEmployee.save();

	const updatedEmployee = await Employee.findByIdAndUpdate(
		employee._id,
		{ userId: userEmployee._id },
		{ new: true }
	);

	if (!updatedEmployee) {
		throw new customAPIErrors("Employee not found after creation", StatusCodes.NOT_FOUND);
	}

	await createLeaveDetailsForUser(String(userEmployee._id));

	// Email credentials to new employee
	const credentialsEmail = `
<div style="font-family: Arial, sans-serif; padding: 20px; background-color: #f9f9f9;">
  <h2>Welcome to NextOfficeFlow, ${name}!</h2>
  <p>Your account has been created. Use the credentials below to log in:</p>
  <table style="border-collapse: collapse; margin: 16px 0;">
    <tr><td style="padding: 8px; font-weight: bold;">Email:</td><td>${email}</td></tr>
    <tr>
      <td style="padding: 8px; font-weight: bold;">Temporary Password:</td>
      <td style="font-family: monospace; font-size: 18px;">${tempPassword}</td>
    </tr>
  </table>
  <p style="color: #d32f2f;"><strong>Please change your password after your first login.</strong></p>
</div>`;

	sentEmail(email, credentialsEmail, "Your NextOfficeFlow Account Credentials");

	await createNotificationByRole({
		message: `New employee added: <strong>${name}</strong>`,
		role: "admin",
		link: "/employee",
		type: "employee",
	});

	await createNotification({
		message: `Welcome to NextOfficeFlow: <strong>${name}</strong>`,
		link: "/employee/my-profile",
		type: "employee",
		userId: updatedEmployee.userId,
	});

	return updatedEmployee;
};

export const updateEmployeeService = async (
	employeeId: string,
	employeeInfo: any,
	requestingUserRole: UserRole
) => {
	if (employeeInfo.role === "admin" && requestingUserRole !== "admin") {
		throw new customAPIErrors(
			"You are not authorized to assign admin role",
			StatusCodes.UNAUTHORIZED
		);
	}

	const employeeUpdate = await Employee.findByIdAndUpdate(
		employeeId,
		{ $set: employeeInfo },
		{ new: true }
	);

	if (!employeeUpdate) {
		throw new customAPIErrors("Employee not found", StatusCodes.NOT_FOUND);
	}

	await User.findByIdAndUpdate(
		employeeUpdate.userId,
		{ $set: { role: employeeInfo.role, email: employeeInfo.email } },
		{ new: true }
	);

	await Promise.all([
		createNotificationByRole({
			message: `Employee updated: <strong>${employeeUpdate.name}</strong>`,
			role: "admin",
			link: "/employee",
			type: "employee",
		}),
		createNotificationByRole({
			message: `Employee updated: <strong>${employeeUpdate.name}</strong>`,
			role: "HR",
			link: "/employee",
			type: "employee",
		}),
	]);

	return employeeUpdate;
};

export const deleteEmployeeService = async (employeeId: string) => {
	const employeeDelete = await Employee.findOneAndDelete({ _id: employeeId }) as any;
	if (!employeeDelete) {
		throw new customAPIErrors("Employee not found", StatusCodes.NOT_FOUND);
	}

	const userDelete = await User.findOneAndDelete({ _id: employeeDelete.userId });
	if (!userDelete) {
		throw new customAPIErrors("User not found", StatusCodes.NOT_FOUND);
	}

	await Promise.all([
		createNotificationByRole({
			message: `Employee removed: <strong>${employeeDelete.name}</strong>`,
			role: "admin",
			link: "/employee",
			type: "employee",
		}),
		createNotificationByRole({
			message: `Employee removed: <strong>${employeeDelete.name}</strong>`,
			role: "HR",
			link: "/employee",
			type: "employee",
		}),
	]);

	return employeeDelete;
};

export const getLeaveDetailsService = async (userId: string) => {
	const leaveDetails = await LeaveDetail.findOne({ userId }).populate("userId");
	if (!leaveDetails) {
		throw new customAPIErrors("Leave details not found", StatusCodes.NOT_FOUND);
	}
	return leaveDetails;
};
