import type {
  Request,
  Response,
} from "express";

import {
  createQuestionSchema,
} from "./question.schema.js";

import {
  createQuestion,
} from "./question.service.js";

export async function createQuestionController(
  req: Request,
  res: Response,
) {
  const data =
    createQuestionSchema.parse(req.body);

  const result =
    await createQuestion(data);

  return res.status(201).json({
    success: true,
    message: "Question created successfully",
    data: result,
  });
}