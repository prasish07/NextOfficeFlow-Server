import { Router, Request, Response } from "express";
import {
	getUserInfo,
	login,
	signOut,
	register,
	singleUserVerification,
	changePassword,
	forgetPassword,
	resetPassword,
	verifyPin,
} from "../controllers/auth.controller";
import { googleOauthHandler } from "../controllers/auth.controller";
import { getGoogleOauthUrl } from "../middleware/getGoogleOauthUrl";
import {
	authorizePermission,
	validateToken,
} from "../middleware/auth.middleware";
import { authLimiter, pinLimiter } from "../middleware/rateLimiter";

const router = Router();

router.post("/user/login", authLimiter, login);
// router.post("/user/logout", validateToken, logout);
router.post("/user/register", register);
router.post("/user/sign-out", validateToken, signOut);

router.post("/oauth", async (req: Request, res: Response) => {
	try {
		const googleOauthURL = await getGoogleOauthUrl();
		res.json({ url: googleOauthURL });
	} catch (error) {
		console.error("Error generating Google OAuth2 URL:", error);
		res.status(500).send("Error generating Google OAuth2 URL");
	}
});

router.post("/oauth/google", googleOauthHandler);

router.get("/user/info", validateToken, getUserInfo);

router.post("/user/verification", pinLimiter, singleUserVerification);

router.post("/user/changePassword", validateToken, changePassword);

router.post("/user/sentCode/resetPassword", authLimiter, forgetPassword);

router.post("/user/resetPassword", resetPassword);

router.post("/user/resetPassword/verify", pinLimiter, verifyPin);

export default router;
