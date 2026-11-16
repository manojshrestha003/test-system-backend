import { Router } from "express";
import { authenticate } from "../../middlewares/auth.middleware.js";
import { authorize } from "../../middlewares/authorize.middleware.js";
import { getDashboardOverviewController,revenueStatisticsController,recentPurchasesController} from "./admin.controller.js";

const router = Router() 

router.get("/overview", authenticate, authorize("ADMIN"), getDashboardOverviewController)
router.get("/revenue-statistics", authenticate, authorize("ADMIN"), revenueStatisticsController)
router.get("/recent-purchase", authenticate, authorize("ADMIN"), recentPurchasesController)

export default router

