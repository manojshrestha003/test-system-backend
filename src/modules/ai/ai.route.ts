
import { Router } from "express";
import { authenticate } from "../../middlewares/auth.middleware.js";
import { authorize } from "../../middlewares/authorize.middleware.js";
import { generateQuestionsController } from "./ai.controller.js";

const router = Router();

router.post(
  "/generate-questions", authenticate, authorize("ADMIN"), generateQuestionsController
);

export default router;