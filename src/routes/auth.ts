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
	googleOauthHandler,
} from "../controllers/auth.controller";
import { getGoogleOauthUrl } from "../middleware/getGoogleOauthUrl";
import { authorizePermission, validateToken } from "../middleware/auth.middleware";
import { authLimiter, pinLimiter } from "../middleware/rateLimiter";
import { validate } from "../middleware/validate";
import {
	LoginSchema,
	RegisterSchema,
	ChangePasswordSchema,
	ForgetPasswordSchema,
	ResetPasswordSchema,
	VerifyPinSchema,
} from "../validators/auth.validator";
import logger from "../utils/logger";

const router = Router();

router.post("/user/login", authLimiter, validate(LoginSchema), login);
router.post("/user/register", validate(RegisterSchema), register);
router.post("/user/sign-out", validateToken, signOut);

router.post("/oauth", async (req: Request, res: Response) => {
	try {
		const googleOauthURL = await getGoogleOauthUrl();
		res.json({ url: googleOauthURL });
	} catch (error) {
		logger.error("Error generating Google OAuth2 URL", { error });
		res.status(500).json({ message: "Error generating Google OAuth2 URL" });
	}
});

router.post("/oauth/google", googleOauthHandler);

router.get("/user/info", validateToken, getUserInfo);

router.post("/user/verification", pinLimiter, validate(VerifyPinSchema), singleUserVerification);

router.post(
	"/user/changePassword",
	validateToken,
	validate(ChangePasswordSchema),
	changePassword
);

router.post(
	"/user/sentCode/resetPassword",
	authLimiter,
	validate(ForgetPasswordSchema),
	forgetPassword
);

router.post("/user/resetPassword", validate(ResetPasswordSchema), resetPassword);

router.post(
	"/user/resetPassword/verify",
	pinLimiter,
	validate(VerifyPinSchema),
	verifyPin
);

export default router;
