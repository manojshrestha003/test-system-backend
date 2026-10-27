import { Router } from "express";
import { authenticate} from "../../middlewares/auth.middleware.js";
import { authorize } from "../../middlewares/authorize.middleware.js";
import {
  createAttemptController,
  getAttemptController,
  getAttemptResultController,
  submitAttemptController,
  saveAnswerController,
  getMyAttemptsController
} from "./attempt.controller.js";

const router = Router();

router.post(
  "/exams/:examId/attempts",authenticate, createAttemptController,
);
router.get(
  "/attempts/:attemptId", authenticate, getAttemptController,
);
router.get(
  "/attempts/:attemptId/result", authenticate, getAttemptResultController,
);
router.patch(
  "/attempts/:attemptId/submit",authenticate, submitAttemptController,
);
router.put(
  "/attempts/:attemptId/answers/:questionId", authenticate ,saveAnswerController,
);
router.get("/my-attempts", authenticate, authorize("STUDENT") ,getMyAttemptsController)

export default router;