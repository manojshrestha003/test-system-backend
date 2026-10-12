import { Router } from "express";
import { authenticate } from "../../middlewares/auth.middleware.js";

import {
  createAttemptController,
  getAttemptController,
  getAttemptResultController,
  submitAttemptController,
  saveAnswerController,
} from "./attempt.controller.js";

const router = Router();

router.use(authenticate);

router.post(
  "/exams/:examId/attempts",
  createAttemptController,
);

router.get(
  "/attempts/:attemptId",
  getAttemptController,
);

router.get(
  "/attempts/:attemptId/result",
  getAttemptResultController,
);

router.patch(
  "/attempts/:attemptId/submit",
  submitAttemptController,
);

router.put(
  "/attempts/:attemptId/answers/:questionId",
  saveAnswerController,
);

export default router;