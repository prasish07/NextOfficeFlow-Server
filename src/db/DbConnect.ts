import logger from "../utils/logger";
import mongoose from "mongoose";

export const DbConnect = async (url: string): Promise<void> => {
	try {
		await mongoose.connect(url);
		logger.info("Connected to DB");
	} catch (err) {
		logger.info(err);
	}
};
