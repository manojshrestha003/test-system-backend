import { Router } from "express";
import { createPaymentController , confirmPaymentController} from "./payment.controller.js";
import { authenticate } from "../../middlewares/auth.middleware.js";

const router = Router();

router.post("/", authenticate, createPaymentController)
router.post("/confirm", authenticate, confirmPaymentController)

export default router;