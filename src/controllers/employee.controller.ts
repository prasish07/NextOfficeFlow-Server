import logger from "../utils/logger";
import { StatusCodes } from "http-status-codes";
import { Request, Response } from "express";
import customAPIErrors from "../errors/customError";
import Employee, { LeaveDetail } from "../models/employee";
import { config } from "../config/config";
import { CustomerRequestInterface } from "../middleware/auth.middleware";
import User from "../models/user";
import { hashPassword, generateTempPassword } from "../utils/auth.helper";
import {
	createNotification,
	createNotificationByRole,
} from "../utils/notification.helper";
import { sentEmail, sentEmailFrom } from "../utils/mailTransporter";

export type employeeProps = {
	name: string;
	position: string;
	department: string;
	status: string;
	team: string;
	manager: string;
	description: string;
	githubUsername?: string;
	appraisalHistory?: string[];
	salary: number;
	startDate: Date;
	endDate: Date;
	userId: string;
	from: string;
	to: string;
};

type EmployeeDocument = Document & employeeProps;

const createLeaveDetails = async (userId: string) => {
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

export const createEmployee = async (req: Request, res: Response) => {
	const {
		name,
		position,
		department,
		team,
		manager,
		description,
		githubUsername,
		appraisalHistory,
		salary,
		startDate,
		endDate,
		email,
		role,
		from,
		to,
		status,
		documents,
	} = req.body;

	const user = (req as CustomerRequestInterface).user;

	if (role === "admin" && user.role !== "admin") {
		throw new customAPIErrors(
			"You are not authorized to create admin position employee",
			StatusCodes.UNAUTHORIZED
		);
	}

	// Generate a cryptographically random temporary password
	const tempPassword = generateTempPassword();
	const encryptedPassword = await hashPassword(tempPassword);

	// Create if same email exist or not
	let existingUser = await User.findOne({ email });

	if (existingUser) {
		throw new customAPIErrors(
			"User with this email already exist",
			StatusCodes.BAD_REQUEST
		);
	}

	// Create new Employee
	const employee = new Employee({
		name,
		position,
		department,
		team,
		manager,
		description,
		salary,
		startDate,
		endDate,
		from,
		to,
		status,
		documents,
	});

	await employee.save();

	// Create new Employee with email and role
	const userEmployee = new User({
		email,
		password: encryptedPassword,
		role,
	});

	await userEmployee.save();

	const updatedEmployee = await Employee.findByIdAndUpdate(
		employee._id,
		{ userId: userEmployee._id },
		{ new: true }
	);

	if (!updatedEmployee) {
		throw new customAPIErrors("Employee not found", StatusCodes.NOT_FOUND);
	}

	await createLeaveDetails(userEmployee._id);

	// Email the new employee their temporary credentials
	const credentialsEmail = `
<div style="font-family: Arial, sans-serif; padding: 20px; background-color: #f9f9f9;">
  <h2>Welcome to NextOfficeFlow, ${name}!</h2>
  <p>Your account has been created. Use the credentials below to log in:</p>
  <table style="border-collapse: collapse; margin: 16px 0;">
    <tr>
      <td style="padding: 8px; font-weight: bold;">Email:</td>
      <td style="padding: 8px;">${email}</td>
    </tr>
    <tr>
      <td style="padding: 8px; font-weight: bold;">Temporary Password:</td>
      <td style="padding: 8px; font-family: monospace; font-size: 18px;">${tempPassword}</td>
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

	res.status(StatusCodes.CREATED).json({
		message: "Employee created successfully",
		data: updatedEmployee,
	});
};

export const updateEmployee = async (req: Request, res: Response) => {
	const employeeInfo = req.body;
	const { employeeId } = req.params;

	const user = (req as CustomerRequestInterface).user;

	if (employeeInfo.role === "admin" && user.role !== "admin") {
		throw new customAPIErrors(
			"You are not authorized to create admin position employee",
			StatusCodes.UNAUTHORIZED
		);
	}

	if (!employeeId) {
		throw new customAPIErrors("Employee Id not found", StatusCodes.NOT_FOUND);
	}

	const employeeUpdate: EmployeeDocument | null =
		await Employee.findByIdAndUpdate(
			employeeId,
			{ $set: employeeInfo },
			{ new: true }
		);

	const userUpdate = await User.findByIdAndUpdate(
		employeeUpdate?.userId,
		{ $set: { role: employeeInfo.role, email: employeeInfo.email } },
		{ new: true }
	);

	if (!employeeUpdate || !userUpdate) {
		throw new customAPIErrors("Employee not found", StatusCodes.NOT_FOUND);
	}

	// create notification for admin and hr about employee update
	createNotificationByRole({
		message: `Employee updated: <strong>${employeeUpdate.name}</strong>`,
		role: "admin",
		link: "/employee",
		type: "employee",
	});

	createNotificationByRole({
		message: `Employee updated: <strong>${employeeUpdate.name}</strong>`,
		role: "HR",
		link: "/employee",
		type: "employee",
	});

	res.status(StatusCodes.OK).json({
		message: "Employee updated successfully",
		data: employeeUpdate,
	});
};

export const deleteEmployee = async (req: Request, res: Response) => {
	const { employeeId } = req.params;

	if (!employeeId) {
		throw new customAPIErrors("Employee Id not found", StatusCodes.NOT_FOUND);
	}

	const employeeDelete = await Employee.findOneAndDelete({ _id: employeeId }) as any;

	if (!employeeDelete) {
		throw new customAPIErrors("Employee not found", StatusCodes.NOT_FOUND);
	}

	const userDelete = await User.findOneAndDelete({ _id: employeeDelete.userId });

	if (!userDelete) {
		throw new customAPIErrors("User not found", StatusCodes.NOT_FOUND);
	}

	createNotificationByRole({
		message: `Employee remove: <strong>${employeeDelete.name}</strong>`,
		role: "admin",
		link: "/employee",
		type: "employee",
	});

	createNotificationByRole({
		message: `Employee remove: <strong>${employeeDelete.name}</strong>`,
		role: "HR",
		link: "/employee",
		type: "employee",
	});

	res.status(StatusCodes.OK).json({
		message: "Employee deleted successfully",
		data: employeeDelete,
	});
};

export const getAllEmployees = async (req: Request, res: Response) => {
	const employees = await Employee.find();

	if (!employees.length) {
		throw new customAPIErrors("No employees found", StatusCodes.NOT_FOUND);
	}

	res.status(StatusCodes.OK).json({
		message: "Employees found",
		data: employees,
	});
};

export const getEmployee = async (req: Request, res: Response) => {
	const { employeeId } = req.params;

	if (!employeeId) {
		throw new customAPIErrors("Employee Id not found", StatusCodes.NOT_FOUND);
	}

	const employee = await Employee.findById(employeeId).populate("userId");

	if (!employee) {
		throw new customAPIErrors("Employee not found", StatusCodes.NOT_FOUND);
	}

	res.status(StatusCodes.OK).json({
		message: "Employee found",
		data: employee,
	});
};

export const getUserInformation = async (req: Request, res: Response) => {
	const { userId } = req.params;
	const userInfo: any = await Employee.findOne({ userId }).populate("userId");
	const currentYear = new Date().getFullYear();

	if (!userInfo) {
		throw new customAPIErrors("User not found", StatusCodes.NOT_FOUND);
	}

	if (
		(userInfo.userId as any).role === "employee" ||
		(userInfo.userId as any).role === "project manager"
	) {
		let leaveDetail = await LeaveDetail.findOne({
			userId: userId,
			year: currentYear,
		});

		if (!leaveDetail) {
			await createLeaveDetails(userId);
			leaveDetail = await LeaveDetail.findOne({ userId, year: currentYear });
		}

		return res.status(StatusCodes.OK).json({
			message: "User found",
			data: {
				...userInfo.toObject(),
				totalPaidLeaveTaken: leaveDetail?.totalPaidLeaveTaken ?? 0,
				availableLeaves: leaveDetail?.availableLeaves ?? 0,
				leavesTaken: leaveDetail?.leavesTaken ?? 0,
				totalUnpaidLeaveTaken: leaveDetail?.totalUnpaidLeaveTaken ?? 0,
			},
		});
	}

	res.status(StatusCodes.OK).json({
		message: "User found",
		data: userInfo,
	});
};

export const getAllUserWithEmployeeRole = async (
	req: Request,
	res: Response
) => {
	let { role } = req.query;
	if (!role) {
		role = ["project manager", "employee"];
	}
	const users = await User.find({ role: { $in: role } });
	if (!users.length) {
		throw new customAPIErrors("No user found", StatusCodes.NOT_FOUND);
	}
	res.status(StatusCodes.OK).json({
		message: "Users found",
		data: users,
	});
};

export const getEmployeeByUserId = async (req: Request, res: Response) => {
	const { userId } = (req as CustomerRequestInterface).user;
	const employee = await Employee.findOne({ userId }).populate("userId");
	if (!employee) {
		throw new customAPIErrors("Employee not found", StatusCodes.NOT_FOUND);
	}
	res.status(StatusCodes.OK).json({
		message: "Employee found",
		data: employee,
	});
};

export const getEmployeeTotalLeaveDetails = async (
	req: Request,
	res: Response
) => {
	let userId: string;
	userId = req.body.userId;
	if (!userId) {
		userId = (req as CustomerRequestInterface).user.userId;
	}
	const leaveDetails = await LeaveDetail.findOne({ userId }).populate("userId");
	if (!leaveDetails) {
		throw new customAPIErrors("Leave details not found", StatusCodes.NOT_FOUND);
	}
	res.status(StatusCodes.OK).json({
		message: "Leave details found",
		data: leaveDetails,
	});
};

export const createLeaveDetailEveryYear = async () => {
	const employees = await Employee.find().populate("userId");
	const currentYear = new Date().getFullYear();

	await Promise.all(
		employees.map(async (employee: any) => {
			if (
				employee.userId.role === "employee" ||
				employee.userId.role === "project manager"
			) {
				const leaveDetail = await LeaveDetail.findOne({
					userId: employee.userId,
					year: currentYear,
				});
				if (!leaveDetail) {
					await createLeaveDetails(employee.userId);
				}
			}
		})
	);

	createNotification({
		message: `Leave details Updated for year: <strong>${currentYear}</strong>`,
		link: "/leave",
		type: "leave",
		userId: "",
	});
};

export const sentResignationMail = async (req: Request, res: Response) => {
	const { email, content } = req.body;

	if (!email || !content) {
		throw new customAPIErrors(
			"Email and content is required",
			StatusCodes.BAD_REQUEST
		);
	}

	const user = (req as CustomerRequestInterface).user;

	const userInfo = await User.findById(user.userId);

	if (!userInfo) {
		throw new customAPIErrors("User not found", StatusCodes.NOT_FOUND);
	}
	sentEmail(email, content, `Resignation from ${userInfo.email}`);

	res.status(StatusCodes.OK).json({
		message: "Email sent successfully",
	});
};

export const notifyAdminAndHRAboutEmployeeEndDates = async () => {
	const employees = await Employee.find();

	if (!employees || employees.length === 0) {
		throw new customAPIErrors(`No employees found`, StatusCodes.NOT_FOUND);
	}

	const oneMonthFromNow = new Date();
	oneMonthFromNow.setMonth(oneMonthFromNow.getMonth() + 1);
	oneMonthFromNow.setHours(0, 0, 0, 0);

	const oneDayFromNow = new Date();
	oneDayFromNow.setDate(oneDayFromNow.getDate() + 1);
	oneDayFromNow.setHours(0, 0, 0, 0);

	await Promise.all(
		employees.map(async (employee) => {
			const employeeEndDate = new Date(employee.endDate);
			employeeEndDate.setHours(0, 0, 0, 0);

			if (employeeEndDate.getTime() === oneMonthFromNow.getTime()) {
				await createNotificationByRole({
					message: `Employee with name ${employee.name} is ending their term in one month`,
					role: "admin",
					link: `/employee`,
					type: "employee",
				});

				await createNotificationByRole({
					message: `Employee with name ${employee.name} is ending their term in one month`,
					role: "HR",
					link: `/employee`,
					type: "employee",
				});

				logger.info(`One-month notification sent for employee ${employee.name}`);
			}

			if (employeeEndDate.getTime() === oneDayFromNow.getTime()) {
				await createNotificationByRole({
					message: `Employee with name ${employee.name} is ending their term in one day`,
					role: "admin",
					link: `/employee`,
					type: "employee",
				});

				await createNotificationByRole({
					message: `Employee with name ${employee.name} is ending their term in one day`,
					role: "HR",
					link: `/employee`,
					type: "employee",
				});

				logger.info(`One-day notification sent for employee ${employee.name}`);
			}
		})
	);
};
