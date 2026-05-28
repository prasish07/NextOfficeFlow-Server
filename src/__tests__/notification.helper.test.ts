import "../__tests__/setup";
import mongoose from "mongoose";
import {
	createNotification,
	createNotificationByRole,
	createNotificationAll,
} from "../utils/notification.helper";
import Notification from "../models/notification";
import User from "../models/user";

describe("notification.helper", () => {
	const createTestUser = async (role = "employee") => {
		return User.create({
			email: `test-${Date.now()}-${Math.random()}@test.com`,
			password: "hashed",
			role,
			verified: true,
		});
	};

	describe("createNotification", () => {
		it("should save a notification for a specific userId", async () => {
			const user = await createTestUser();

			await createNotification({
				message: "Test notification",
				link: "/test",
				type: "test",
				userId: user._id,
			});

			const notifications = await Notification.find({ userId: user._id });
			expect(notifications).toHaveLength(1);
			expect(notifications[0].message).toBe("Test notification");
			expect(notifications[0].link).toBe("/test");
		});

		it("should properly await the save (not fire-and-forget)", async () => {
			// This test verifies BUG-002 is fixed: notification IS in DB after await
			const user = await createTestUser();

			// If save() was not awaited, the notification might not be there yet
			await createNotification({
				message: "Must be saved",
				link: "/verify",
				type: "test",
				userId: user._id,
			});

			const found = await Notification.findOne({
				userId: user._id,
				message: "Must be saved",
			});
			expect(found).not.toBeNull();
		});
	});

	describe("createNotificationByRole", () => {
		it("should send notification to all users with given role", async () => {
			const admin1 = await createTestUser("admin");
			const admin2 = await createTestUser("admin");
			const employee = await createTestUser("employee");

			await createNotificationByRole({
				message: "Admin alert",
				link: "/admin",
				type: "system",
				role: "admin",
			});

			const adminNotifs = await Notification.find({
				userId: { $in: [admin1._id, admin2._id] },
			});
			const employeeNotifs = await Notification.find({
				userId: employee._id,
			});

			expect(adminNotifs).toHaveLength(2);
			expect(employeeNotifs).toHaveLength(0); // employees not notified
		});

		it("should use Promise.all (not forEach) — all saves complete", async () => {
			// Create several users
			const users = await Promise.all(
				Array.from({ length: 5 }, () => createTestUser("HR"))
			);

			await createNotificationByRole({
				message: "HR bulk notification",
				link: "/hr",
				type: "hr",
				role: "HR",
			});

			const count = await Notification.countDocuments({
				message: "HR bulk notification",
			});
			// All 5 HR users should have gotten the notification
			expect(count).toBe(5);
		});
	});

	describe("createNotificationAll", () => {
		it("should send notification to every user in the system", async () => {
			await createTestUser("admin");
			await createTestUser("employee");
			await createTestUser("HR");

			await createNotificationAll({
				message: "System-wide announcement",
				link: "/announcement",
				type: "announcement",
			});

			const count = await Notification.countDocuments({
				message: "System-wide announcement",
			});
			expect(count).toBe(3);
		});
	});
});
