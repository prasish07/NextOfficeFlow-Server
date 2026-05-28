/**
 * Project Service — business logic for project management.
 */
import Project from "../models/project";
import Comment from "../models/comment";
import Attachment from "../models/attachment";
import Employee from "../models/employee";
import customAPIErrors from "../errors/customError";
import { StatusCodes } from "http-status-codes";
import { createNotification, createNotificationByRole } from "../utils/notification.helper";

export const createProjectService = async (body: any, userId: string) => {
	const project = await Project.create({ ...body, userId });

	// Fire-and-forget notifications (non-blocking)
	void createNotificationByRole({
		message: `New project created: ${project.title}`,
		role: "project manager",
		link: `/project/${project._id}`,
		type: "project",
	});
	void createNotificationByRole({
		message: `New project created: ${project.title}`,
		role: "admin",
		link: `/project/${project._id}`,
		type: "project",
	});

	const assignees: string[] = project.assigneeId || [];
	void Promise.all(
		assignees.map((assigneeId) =>
			createNotification({
				message: `You have been assigned to project: ${project.title}`,
				link: `/project/${project._id}`,
				type: "project",
				userId: assigneeId,
			})
		)
	);

	return project;
};

export const updateProjectService = async (projectId: string, projectInfo: any) => {
	const project = await Project.findByIdAndUpdate(projectId, projectInfo, { new: true }).populate("userId");

	if (!project) {
		throw new customAPIErrors(`No project found with id: ${projectId}`, StatusCodes.NOT_FOUND);
	}

	const pm = await Employee.findOne({ userId: project.userId });
	const pmName = pm?.name ?? "Unknown";

	void createNotificationByRole({
		message: `Project "${project.title}" was updated by ${pmName}`,
		role: "admin",
		link: `/project/${project._id}`,
		type: "project",
	});

	const users: any[] = [...(project.assigneeId || []), project.userId];
	void Promise.all(
		users.map((uid) =>
			createNotification({
				message: `Project "${project.title}" was updated by ${pmName}`,
				link: `/project/${project._id}`,
				type: "project",
				userId: uid,
			})
		)
	);

	return project;
};

export const deleteProjectService = async (projectId: string) => {
	const project = await Project.findOneAndDelete({ _id: projectId }) as any;
	if (!project) {
		throw new customAPIErrors(`No project found with id: ${projectId}`, StatusCodes.NOT_FOUND);
	}

	await Comment.deleteMany({ projectId });
	await Attachment.deleteMany({ projectId });

	void createNotificationByRole({
		message: `Project "${project.title}" was deleted`,
		role: "admin",
		link: `/project`,
		type: "project",
	});

	return project;
};

export const getProjectStatusCountService = async () => {
	// Use MongoDB aggregation instead of in-memory counting (PER-006 fix)
	const statusCounts = await Project.aggregate([
		{
			$group: {
				_id: "$status",
				count: { $sum: 1 },
			},
		},
	]);

	const overDueCount = await Project.countDocuments({
		endDate: { $lt: new Date() },
		status: { $nin: ["completed", "cancelled", "overdue"] },
	});

	const total = await Project.countDocuments();

	const counts: Record<string, number> = {};
	statusCounts.forEach(({ _id, count }) => {
		counts[_id] = count;
	});

	return {
		total,
		toDo: counts["To-Do"] ?? 0,
		onGoing: counts["in-progress"] ?? 0,
		completed: counts["completed"] ?? 0,
		cancel: counts["cancelled"] ?? 0,
		overDue: overDueCount,
	};
};
