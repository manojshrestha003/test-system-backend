import type { Request, Response } from "express";

import { generateQuestions } from "./ai.service.js";
import { generateQuestionsRequestSchema } from "./ai.schema.js";

export async function generateQuestionsController(
  req: Request,
  res: Response,
) {
  const input = generateQuestionsRequestSchema.parse(req.body);
  const questions = await generateQuestions(input);

  return res.status(200).json({
    success: true,
    message: "Questions generated successfully",
    data: { questions },
  });
}