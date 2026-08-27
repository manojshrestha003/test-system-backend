import { Router } from "express";
import { createQuestionSetController, getAllQuestionsetController } from "./questionset.controller.js";
import { authenticate } from "../../middlewares/auth.middleware.js";
import { authorize } from "../../middlewares/authorize.middleware.js";
import { getQuestionSetByIdController } from "./questionset.controller.js";

const router = Router();

router.post("/create", authenticate, authorize("ADMIN") , createQuestionSetController)
router.get("/", authenticate, getAllQuestionsetController)
router.get("/:questionSetId", authenticate, getQuestionSetByIdController)
export default router