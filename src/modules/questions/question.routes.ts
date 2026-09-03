import { Router } from "express";

import { authenticate } from "../../middlewares/auth.middleware.js";
import { authorize } from "../../middlewares/authorize.middleware.js";
import { createQuestionController } from "./question.controller.js";

const router = Router();

router.post(
	"/",
	authenticate,
	authorize("ADMIN"),
	createQuestionController,
);

export default router;
