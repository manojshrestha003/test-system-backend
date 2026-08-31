import type { Request, Response } from "express";
import { createQuestionSet, getAllQuestionSets, getQuestionSetById,
     updateQuestionSet, deleteQuestionSet, updateStatus } from "./questions.service.js";
import { createQuestionSetSchema, updateQuestionSetSchema,
     questionSetIdParamSchema } from "./questionSet.schema.js";

const createQuestionSetController  = async(req: Request, res: Response) =>{
    const data = createQuestionSetSchema.parse(req.body)

    const questionSet =  await createQuestionSet(data);

    return res.status(201).json({
        success: true,
        message: "Question sets created successfully",
        data: {questionSet}
    })

}

const getAllQuestionsetController = async (req: Request, res: Response) =>{
    const questionSets = await getAllQuestionSets();

    return res.status(200).json({
        success: true,
        message: "Questionsets fetched successfully",
        data: {questionSets}
    })
}

const getQuestionSetByIdController = async (req: Request, res: Response) =>{
    const { questionSetId } = questionSetIdParamSchema.parse(req.params);
    
    const questionSet = await getQuestionSetById(questionSetId);

    return res.status(200).json({
        success: true,
        message: "Questionset fetched successfully",
        data: {questionSet}
    })
}

const updateQuestionsetController = async (req: Request, res: Response) =>{
    const { questionSetId } = questionSetIdParamSchema.parse(req.params);

    const data = updateQuestionSetSchema.parse(req.body);

    const questionSet = await updateQuestionSet(questionSetId, data);

    return res.status(200).json({
        success: true,
        message: "Questionset updated successfully",
        data: {questionSet}
    })
}

const deleteQUestionSetController =  async(req:Request, res: Response)=>{   
    const { questionSetId } = questionSetIdParamSchema.parse(req.params);
    
      const question = await deleteQuestionSet(questionSetId);
    
      return res.status(200).json({
        success: true,
        message: "Question set  deleted successfully",
        data: {  question},
      });

}

const updateStatusController = async (req: Request, res: Response) =>{
    const {questionSetId} = questionSetIdParamSchema.parse(req.params)

    const questionSet =  await updateStatus(questionSetId)

    return res.status(200).json({
        status: true,
        message:"Deactivated  successfully",
        data: {questionSet}
    })

}

export {createQuestionSetController, getAllQuestionsetController, 
    getQuestionSetByIdController, updateQuestionsetController, 
    deleteQUestionSetController, updateStatusController}