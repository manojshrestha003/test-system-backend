import { Router } from "express";
import {
	createPurchaseController,
	getAllPurchasesController,
} from "./purchase.controller.js";
import { authenticate } from "../../middlewares/auth.middleware.js";
import { authorize } from "../../middlewares/authorize.middleware.js";

const router = Router();

router.post("/", authenticate, createPurchaseController)
router.get("/", authenticate, authorize("ADMIN"), getAllPurchasesController)

export default router;