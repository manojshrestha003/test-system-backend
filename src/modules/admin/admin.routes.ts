import { Router } from "express";
import { authenticate } from "../../middlewares/auth.middleware.js";
import { authorize } from "../../middlewares/authorize.middleware.js";
import { getDashboardOverviewController } from "./admin.controller.js";

const router = Router() 

router.get("/overview", authenticate, authorize("ADMIN"), getDashboardOverviewController)

export default router

