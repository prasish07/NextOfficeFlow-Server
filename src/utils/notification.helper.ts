import Notification from "../models/notification";
import User from "../models/user";

interface NotificationProps {
	message: string;
	link: string;
	type: string;
	userId?: any;
	role?: string;
}

/**
 * Send a notification to every user in the system.
 */
export const createNotificationAll = async (
	data: NotificationProps
): Promise<void> => {
	const { message, link, type } = data;
	const users = await User.find({});

	await Promise.all(
		users.map(async (user) => {
			const notification = new Notification({
				userId: user._id,
				message,
				link,
				type,
				createdAt: new Date(),
			});
			await notification.save();
		})
	);
};

/**
 * Send a notification to a specific user by userId.
 */
export const createNotification = async (
	data: NotificationProps
): Promise<void> => {
	const { message, link, type, userId } = data;

	const notification = new Notification({
		userId,
		message,
		link,
		type,
		createdAt: new Date(),
	});
	await notification.save();
};

/**
 * Send a notification to all users that have a specific role.
 */
export const createNotificationByRole = async (
	data: NotificationProps
): Promise<void> => {
	const { message, link, type, role } = data;
	const users = await User.find({ role });

	await Promise.all(
		users.map(async (user) => {
			const notification = new Notification({
				userId: user._id,
				message,
				link,
				type,
				createdAt: new Date(),
			});
			await notification.save();
		})
	);
};
