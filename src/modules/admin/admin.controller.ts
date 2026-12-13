import type { Request, Response } from "express";
import { z } from "zod";
import {
  getDashboardOverview,
  getRevenueStatistics,
  getRecentPurchases,
  getRecentAttempts,
  getAdminDashboard,
  getStudentPurchases,
  getStudentAttempts,
  getStudentAttemptResult,
} from "./admin.service.js";
import type { DashboardSection } from "./admin.service.js";
import {
  assignStudentToAdmin,
  unassignStudent,
} from "./assignments.service.js";


//Dashboard overview
const getDashboardOverviewController = async (
  req: Request,
  res: Response,
) => {
  const overview = await getDashboardOverview(req.user!);
  return res.status(200).json({
    success: true,
    message: "Dashboard overview fetched successfully",
    data: overview,
  });
};

//revenue statistics 
const revenueStatisticsController = async(req:Request, res: Response) =>{
  const revenue = await getRevenueStatistics(req.user!);

  return res.status(200).json({
    success: true,
    message: "Revenue statistics fetched successfully",
    data: revenue,
  });
}

//refcent purchase  controller 
const recentPurchasesController = async (   req: Request,
  res: Response,
) =>{
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(
    100,
    Math.max(1, Number(req.query.limit) || 10),
  );

  const result = await getRecentPurchases(req.user!, page, limit);

  return res.status(200).json({
    success: true,
    message: "Recent purchases fetched successfully",
    data: result,
  });
}

//get recent attempts controller 
const recentAttemptsController  = async(req: Request, res:Response) =>{
  const page = Math.max(
    1,
    Number(req.query.page) || 1,
  );

  const limit = Math.min(
    100,
    Math.max(1, Number(req.query.limit) || 10),
  );

  const result = await getRecentAttempts(req.user!, page, limit);

  return res.status(200).json({
    success: true,
    message: "Recent attempts fetched successfully",
    data: result,
  });
};

const dashboardSections = [
  "overview",
  "revenue",
  "recentPurchases",
  "recentAttempts",
] as const;

const dashboardQuerySchema = z.object({
  sections: z
    .string()
    .optional()
    .transform((value) =>
      value
        ? value.split(",").map((section) => section.trim()).filter(Boolean)
        : [...dashboardSections],
    )
    .pipe(z.array(z.enum(dashboardSections)).min(1)),
  purchasesPage: z.coerce.number().int().min(1).default(1),
  purchasesLimit: z.coerce.number().int().min(1).max(100).default(10),
  attemptsPage: z.coerce.number().int().min(1).default(1),
  attemptsLimit: z.coerce.number().int().min(1).max(100).default(10),
});

const adminDashboardController = async (req: Request, res: Response) => {
  const query = dashboardQuerySchema.parse(req.query);
  const data = await getAdminDashboard({
    actor: req.user!,
    sections: query.sections as DashboardSection[],
    purchasesPage: query.purchasesPage,
    purchasesLimit: query.purchasesLimit,
    attemptsPage: query.attemptsPage,
    attemptsLimit: query.attemptsLimit,
  });

  return res.status(200).json({
    success: true,
    message: "Dashboard data fetched successfully",
    data,
  });
};

const studentIdParamSchema = z.object({
  studentId: z.string().uuid(),
});

const assignmentBodySchema = z.object({
  adminId: z.string().uuid(),
});

const studentActivityQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
});

const studentAttemptParamSchema = studentIdParamSchema.extend({
  attemptId: z.string().uuid(),
});

const assignStudentController = async (req: Request, res: Response) => {
  const { studentId } = studentIdParamSchema.parse(req.params);
  const { adminId } = assignmentBodySchema.parse(req.body);
  const assignment = await assignStudentToAdmin(
    adminId,
    studentId,
    req.user!.id,
  );

  return res.status(200).json({
    success: true,
    message: "Student assigned successfully",
    data: assignment,
  });
};

const unassignStudentController = async (req: Request, res: Response) => {
  const { studentId } = studentIdParamSchema.parse(req.params);
  const assignment = await unassignStudent(studentId);

  return res.status(200).json({
    success: true,
    message: "Student unassigned successfully",
    data: assignment,
  });
};

const studentPurchasesController = async (req: Request, res: Response) => {
  const { studentId } = studentIdParamSchema.parse(req.params);
  const purchases = await getStudentPurchases(req.user!, studentId);

  return res.status(200).json({
    success: true,
    message: "Student purchases fetched successfully",
    data: { purchases },
  });
};

const studentAttemptsController = async (req: Request, res: Response) => {
  const { studentId } = studentIdParamSchema.parse(req.params);
  const query = studentActivityQuerySchema.parse(req.query);
  const attempts = await getStudentAttempts(
    req.user!,
    studentId,
    query.page,
    query.limit,
  );

  return res.status(200).json({
    success: true,
    message: "Student attempts fetched successfully",
    data: attempts,
  });
};

const studentAttemptResultController = async (
  req: Request,
  res: Response,
) => {
  const { studentId, attemptId } = studentAttemptParamSchema.parse(req.params);
  const result = await getStudentAttemptResult(
    req.user!,
    studentId,
    attemptId,
  );

  return res.status(200).json({
    success: true,
    message: "Student attempt result fetched successfully",
    data: result,
  });
};

export {
  getDashboardOverviewController,
  revenueStatisticsController,
  recentPurchasesController,
  recentAttemptsController,
  adminDashboardController,
  assignStudentController,
  unassignStudentController,
  studentPurchasesController,
  studentAttemptsController,
  studentAttemptResultController,
};

