import type { Request, Response } from "express";
import { createQuestionSet, getAllQuestionSets, getQuestionSetById } from "./questions.service.js";
import { createQuestionSetSchema } from "./questionSet.schema.js";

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
    const { questionSetId } = req.params;
    
    const questionSet = await getQuestionSetById(questionSetId);

    return res.status(200).json({
        success: true,
        message: "Questionset fetched successfully",
        data: {questionSet}
    })
}

export {createQuestionSetController, getAllQuestionsetController, getQuestionSetByIdController}