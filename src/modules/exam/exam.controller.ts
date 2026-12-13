import type { Request , Response } from "express";

import { createExam, deleteExam, listAdminExams, startExam, updateExam } from "./exam.service.js";
import { createExamSchema, examIdParams, examListQuerySchema, updateExamSchema } from "./exam.schema.js";

const createExamController  = async (req: Request, res: Response) =>{
    if (!req.user) {
        return res.status(401).json({ success: false, message: "Authentication required" });
    }
    const data = createExamSchema.parse(req.body);
    const exam = await createExam(data, req.user.id);

    return res.status(201).json({
        success: true,
        message: "Exam created Successfully",
        data:exam,
    })

}

const startExamController = async (req: Request, res: Response) => {
    const { examId } = examIdParams.parse(req.params);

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

const listAdminExamsController = async (req: Request, res: Response) => {
    if (!req.user) {
        return res.status(401).json({ success: false, message: "Authentication required" });
    }
    const { search } = examListQuerySchema.parse(req.query);
    const exams = await listAdminExams(req.user.id, search);
    return res.status(200).json({ success: true, data: { exams } });
};

export { createExamController, listAdminExamsController, startExamController }

export const updateExamController = async (req: Request, res: Response) => {
    const { examId } = examIdParams.parse(req.params);
    if (!req.user) return res.status(401).json({ success: false, message: "Authentication required" });
    const changes = updateExamSchema.parse(req.body);
    const exam = await updateExam(examId, req.user.id, changes);
    return res.status(200).json({ success: true, data: exam });
};

export const deleteExamController = async (req: Request, res: Response) => {
    const { examId } = examIdParams.parse(req.params);
    if (!req.user) return res.status(401).json({ success: false, message: "Authentication required" });
    await deleteExam(examId, req.user.id);
    return res.status(204).end();
};
