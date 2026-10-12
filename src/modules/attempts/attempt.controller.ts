import type {
  Request,
  Response,
} from "express";
import { z } from "zod";

import {
  createAttempt,
  getAttempt,
  getAttemptResult,
  submitAttempt,
  saveAnswer,
} from "./attempt.service.js";
import { saveAnswerSchema } from "./attempt-answer.schema.js";

const attemptIdSchema = z.object({
  examId: z.string().uuid("Invalid exam ID"),
});

const attemptParamSchema = z.object({
  attemptId: z.string().uuid("Invalid attempt ID"),
});

const answerParamSchema = z.object({
  questionId: z.string().uuid("Invalid question ID"),
});

export async function createAttemptController(
  req: Request,
  res: Response,
) {
  const { examId } = attemptIdSchema.parse(req.params);
  const userId = req.user?.id;

  if (!userId) {
    return res.status(401).json({
      success: false,
      message: "Authentication required",
    });
  }

  const attempt =
    await createAttempt(
      userId,
      examId,
    );

  return res.status(201).json({
    success: true,
    message: "Exam attempt started successfully",
    data: attempt,
  });
}

export async function getAttemptController(
  req: Request,
  res: Response,
) {
  const { attemptId } = attemptParamSchema.parse(req.params);
  const userId = req.user?.id;

  if (!userId) {
    return res.status(401).json({
      success: false,
      message: "Authentication required",
    });
  }

  const attempt = await getAttempt(userId, attemptId);

  return res.status(200).json({
    success: true,
    message: "Attempt fetched successfully",
    data: attempt,
  });
}

export async function submitAttemptController(
  req: Request,
  res: Response,
) {
  const { attemptId } = attemptParamSchema.parse(req.params);
  const userId = req.user?.id;

  if (!userId) {
    return res.status(401).json({
      success: false,
      message: "Authentication required",
    });
  }

  const result = await submitAttempt(userId, attemptId);

  return res.status(200).json({
    success: true,
    message: "Attempt submitted successfully",
    data: result,
  });
}

export async function getAttemptResultController(
  req: Request,
  res: Response,
) {
  const { attemptId } = attemptParamSchema.parse(req.params);
  const userId = req.user?.id;

  if (!userId) {
    return res.status(401).json({
      success: false,
      message: "Authentication required",
    });
  }

  const data = await getAttemptResult(userId, attemptId);

  return res.status(200).json({
    success: true,
    message: "Attempt result fetched successfully",
    data,
  });
}

export async function saveAnswerController(
  req: Request,
  res: Response,
) {
  const { attemptId } = attemptParamSchema.parse(req.params);
  const { questionId } = answerParamSchema.parse(req.params);
  const { selectedOptionId } = saveAnswerSchema.parse(req.body);
  const userId = req.user?.id;

  if (!userId) {
    return res.status(401).json({
      success: false,
      message: "Authentication required",
    });
  }

  const answer = await saveAnswer(
    userId,
    attemptId,
    questionId,
    { selectedOptionId },
  );

  return res.status(200).json({
    success: true,
    message: "Answer saved successfully",
    data: answer,
  });
}