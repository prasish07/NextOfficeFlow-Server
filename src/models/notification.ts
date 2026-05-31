import mongoose from "mongoose";

interface INotification extends mongoose.Document {
	userId: mongoose.Types.ObjectId;
	message: string;
	isSeen: boolean;
	link: string;
	type: string;
	createdAt: Date;
	updatedAt: Date;
}

const notificationSchema = new mongoose.Schema({
	userId: {
		type: mongoose.Schema.Types.ObjectId,
		ref: "User",
	},
	message: { type: String },
	isSeen: { type: Boolean, default: false },
	link: { type: String },
	type: { type: String },
	createdAt: { type: Date, default: Date.now },
	updatedAt: { type: Date, default: Date.now },
});

const Notification = mongoose.model<INotification>(
	"Notification",
	notificationSchema
);

export default Notification;
