import { z } from "zod";
import { inviteStudent } from "./invitations.service.js";
import { Router } from "express";
import { invitationLimiter } from "../../middlewares/rateLimit.js";
import { authenticate } from "../../middlewares/auth.middleware.js";
import { authorize } from "../../middlewares/authorize.middleware.js";
import {
  adminDashboardController,
  getDashboardOverviewController,
  revenueStatisticsController,
  recentPurchasesController,
  recentAttemptsController,
  assignStudentController,
  unassignStudentController,
  studentPurchasesController,
  studentAttemptsController,
  studentAttemptResultController,
} from "./admin.controller.js";

const router = Router();

const admins = ["ADMIN", "SUPER_ADMIN"];

router.get("/", authenticate, authorize(...admins), adminDashboardController);
router.get("/overview", authenticate, authorize(...admins), getDashboardOverviewController);
router.get("/revenue-statistics", authenticate, authorize(...admins), revenueStatisticsController);
router.get("/recent-purchase", authenticate, authorize(...admins), recentPurchasesController);
router.get("/recent-attempts", authenticate, authorize(...admins), recentAttemptsController);
router.get("/students/:studentId/purchases", authenticate, authorize(...admins), studentPurchasesController);
router.get("/students/:studentId/attempts", authenticate, authorize(...admins), studentAttemptsController);
router.get("/students/:studentId/attempts/:attemptId/result", authenticate, authorize(...admins), studentAttemptResultController);
router.post("/students/invitations", authenticate, authorize("ADMIN"), invitationLimiter, async (req, res) => {
  const email = z.string().trim().email().max(255).toLowerCase().parse(req.body?.email);
  await inviteStudent(req.user!.id, email);
  res.status(201).json({ success: true, message: "Invitation sent" });
});

router.put("/students/:studentId/assignment", authenticate, authorize("SUPER_ADMIN"), assignStudentController);
router.delete("/students/:studentId/assignment", authenticate, authorize("SUPER_ADMIN"), unassignStudentController);

export default router;

