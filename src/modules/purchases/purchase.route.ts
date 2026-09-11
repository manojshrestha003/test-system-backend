import { Router } from "express";
import { createPurchaseController } from "./purchase.controller.js";
import { authenticate } from "../../middlewares/auth.middleware.js";

const router = Router();

router.post("/", authenticate, createPurchaseController)

export default router;