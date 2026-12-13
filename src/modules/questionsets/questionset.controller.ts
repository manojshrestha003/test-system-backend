import type { Request, Response } from "express";
import { createQuestionSet, getAllQuestionSets, getQuestionSetById,
    updateQuestionSet, deleteQuestionSet, updateStatus,
    checkQuestionSetAcces } from "./questions.service.js";
import { getExamsByQuestionSet } from "../exam/exam.service.js";

import { createQuestionSetSchema, updateQuestionSetSchema,
    questionSetIdParamSchema, questionSetListQuerySchema } from "./questionSet.schema.js";

const createQuestionSetController  = async(req: Request, res: Response) =>{
    const data = createQuestionSetSchema.parse(req.body)

    const questionSet =  await createQuestionSet(req.user!, data);

    return res.status(201).json({
        success: true,
        message: "Question sets created successfully",
        data: {questionSet}
    })

}

const getAllQuestionsetController = async (req: Request, res: Response) =>{
    const { categoryId, search, page, limit } = questionSetListQuerySchema.parse(req.query);
    const result = await getAllQuestionSets(req.user!, categoryId, search, page, limit);

    return res.status(200).json({
        success: true,
        message: "Questionsets fetched successfully",
        data: result,
    })
}

const getQuestionSetByIdController = async (req: Request, res: Response) =>{
    const { questionSetId } = questionSetIdParamSchema.parse(req.params);

    const questionSet = await getQuestionSetById(req.user!, questionSetId);

    return res.status(200).json({
        success: true,
        message: "Questionset fetched successfully",
        data: {questionSet}
    })
}

const checkQuestionSetAccessController = async (req: Request, res: Response) => {
    const { questionSetId } = questionSetIdParamSchema.parse(req.params);
    const userId = req.user?.id;

    if (!userId) {
        return res.status(401).json({
            success: false,
            message: "Authentication required",
        });
    }

    const access = await checkQuestionSetAcces(req.user!, questionSetId);

    return res.status(200).json({
        success: true,
        message: "Question set access checked successfully",
        data: access,
    });
}

const updateQuestionsetController = async (req: Request, res: Response) =>{
    const { questionSetId } = questionSetIdParamSchema.parse(req.params);

    const data = updateQuestionSetSchema.parse(req.body);

    const questionSet = await updateQuestionSet(req.user!, questionSetId, data);

    return res.status(200).json({
        success: true,
        message: "Questionset updated successfully",
        data: {questionSet}
    })
}

const deleteQUestionSetController =  async(req:Request, res: Response)=>{
    const { questionSetId } = questionSetIdParamSchema.parse(req.params);

      const question = await deleteQuestionSet(req.user!, questionSetId);

      return res.status(200).json({
        success: true,
        message: "Question set  deleted successfully",
        data: {  question},
      });

}

const updateStatusController = async (req: Request, res: Response) =>{
    const {questionSetId} = questionSetIdParamSchema.parse(req.params)

    const questionSet =  await updateStatus(req.user!, questionSetId)

    return res.status(200).json({
        status: true,
        message:"Deactivated  successfully",
        data: {questionSet}
    })

}

const getQuestionSetExamsController = async (
  req: Request,
  res: Response,
) => {
  const { questionSetId } = questionSetIdParamSchema.parse(req.params);
  const userId = req.user?.id;

  if (!userId) {
    return res.status(401).json({
      success: false,
      message: "Authentication required",
    });
  }

  const exams = await getExamsByQuestionSet(req.user!, questionSetId);

  return res.status(200).json({
    success: true,
    message: "Exams fetched successfully",
    data: { exams },
  });
};

export {createQuestionSetController, getAllQuestionsetController,
    getQuestionSetByIdController, updateQuestionsetController,
    deleteQUestionSetController, updateStatusController,
    checkQuestionSetAccessController, getQuestionSetExamsController}