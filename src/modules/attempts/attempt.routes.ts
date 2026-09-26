import { Router } from "express";
import { authenticate } from "../../middlewares/auth.middleware.js";

import {
  createAttemptController,
  getAttemptController,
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

router.patch(
  "/attempts/:attemptId/submit",
  submitAttemptController,
);

router.put(
  "/attempts/:attemptId/answers/:questionId",
  saveAnswerController,
);

export default router;