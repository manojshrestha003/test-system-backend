import type {
  Request,
  Response,
} from "express";

import {
  createQuestionSchema,
  questionIdParamSchema,
  updateQuestionSchema,
} from "./question.schema.js";

import {
  questionSetIdParamSchema,
} from "../questionsets/questionSet.schema.js";

import {
  createQuestion,
  getQuestionSetByQuestionSet,
  getQuestionById,
  updateQuestion,
  deactivateQuestion,
} from "./question.service.js";

export async function createQuestionController(
  req: Request,
  res: Response,
) {
  const data =
    createQuestionSchema.parse(req.body);

  const result =
    await createQuestion(req.user!, data);

  return res.status(201).json({
    success: true,
    message: "Question created successfully",
    data: result,
  });
}

export async function getQuestionsByQuestionSetController(
  req: Request,
  res: Response,
) {
  const { questionSetId } =
    questionSetIdParamSchema.parse(req.params);

  const questions =
    await getQuestionSetByQuestionSet(req.user!,
      questionSetId,
    );

  return res.status(200).json({
    success: true,
    message: "Questions fetched successfully",
    data: { questions },
  });
}

export async function getQuestionByIdController(
  req: Request,
  res: Response,
) {
  const { questionId } =
    questionIdParamSchema.parse(req.params);

  const question = await getQuestionById(req.user!, questionId);

  return res.status(200).json({
    success: true,
    message: "Question fetched successfully",
    data: { question },
  });
}

export async function updateQuestionController(
  req: Request,
  res: Response,
) {
  const { questionId } =
    questionIdParamSchema.parse(req.params);
  const data = updateQuestionSchema.parse(req.body);

  const question = await updateQuestion(req.user!, questionId, data);

  return res.status(200).json({
    success: true,
    message: "Question updated successfully",
    data: { question },
  });
}

//Deactivate questions

const deactivateQuestionController = async (req: Request, res: Response) =>{
  const { questionId } =
    questionIdParamSchema.parse(req.params);

  const question = await deactivateQuestion(req.user!, questionId);
  return res.status(200).json({
    success: true,
    message:
      "Question deactivated successfully",
    data: { question },
  });

}

export {deactivateQuestionController}