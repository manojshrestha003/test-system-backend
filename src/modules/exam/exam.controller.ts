import type { Request , Response } from "express";
import { z } from "zod";

import { createExam, startExam } from "./exam.service.js";
import { createExamSchema } from "./exam.schema.js";

const createExamController  = async (req: Request, res: Response) =>{
    const data = createExamSchema.parse(req.body);
    const exam  =  await createExam(data);

    return res.status(201).json({
        success: true,
        message: "Exam created Successfully",
        data:exam,
    })

}

const startExamController = async (req: Request, res: Response) => {
    const { examId } = z.object({
        examId: z.string().uuid("Invalid exam ID"),
    }).parse(req.params);

    const userId = req.user?.id;

    if (!userId) {
        return res.status(401).json({
            success: false,
            message: "Authentication required",
        });
    }

    const data = await startExam(userId, examId);

    return res.status(200).json({
        success: true,
        message: "Exam started successfully",
        data,
    });
};

export { createExamController, startExamController }