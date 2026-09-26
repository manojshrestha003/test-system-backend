import { Router } from "express";
import { createExamController, startExamController } from "./exam.controller.js";
import { authenticate } from "../../middlewares/auth.middleware.js";
import { authorize } from "../../middlewares/authorize.middleware.js";

const router = Router();

router.post("/create", authenticate, authorize("ADMIN"), createExamController);
router.post("/start/:examId", authenticate, startExamController);

export default router;