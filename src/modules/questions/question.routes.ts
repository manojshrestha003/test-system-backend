import { Router } from "express";

import { authenticate } from "../../middlewares/auth.middleware.js";
import { authorize } from "../../middlewares/authorize.middleware.js";
import { cloudinaryUpload } from "../../config/multer.js";
import { uploadQuestionImageController } from "../../services/cloudinary.controller.js";
import {
	createQuestionController,
	getQuestionsByQuestionSetController,
	getQuestionByIdController,
	updateQuestionController,
    deactivateQuestionController
} from "./question.controller.js";

const router = Router();

router.post(
	"/upload-image",
	authenticate,
	authorize("ADMIN"),
	cloudinaryUpload.single("image"),
	uploadQuestionImageController,
);

router.post(
	"/",
	authenticate,
	authorize("ADMIN"),
	createQuestionController,
);
router.get(
	"/question-set/:questionSetId",
	authenticate,
	getQuestionsByQuestionSetController,
);
router.get(
	"/:questionId",
	authenticate,
	getQuestionByIdController,
);
router.patch(
	"/:questionId",
	authenticate,
	authorize("ADMIN"),
	updateQuestionController,
);

router.delete("/:questionId", authenticate, authorize("ADMIN"), deactivateQuestionController)

export default router;
