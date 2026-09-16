import { Router } from "express";
import { createPaymentController } from "./payment.controller.js";
import { authenticate } from "../../middlewares/auth.middleware.js";

const router = Router();

router.post("/", authenticate, createPaymentController)

export default router;