import { Router } from "express";
import { createExamController, deleteExamController, listAdminExamsController, startExamController, updateExamController } from "./exam.controller.js";
import { authenticate } from "../../middlewares/auth.middleware.js";
import { authorize } from "../../middlewares/authorize.middleware.js";

const router = Router();
router.get("/mine", authenticate, authorize("ADMIN"), listAdminExamsController);

router.post("/create", authenticate, authorize("ADMIN"), createExamController);
router.patch("/:examId", authenticate, authorize("ADMIN"), updateExamController);
router.delete("/:examId", authenticate, authorize("ADMIN"), deleteExamController);
router.post("/start/:examId", authenticate, startExamController);

export default router;
