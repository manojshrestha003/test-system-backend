import { Router } from "express";
import { createQuestionSetController, getAllQuestionsetController } from "./questionset.controller.js";
import { authenticate } from "../../middlewares/auth.middleware.js";
import { authorize } from "../../middlewares/authorize.middleware.js";
import { getQuestionSetByIdController, updateQuestionsetController, 
    deleteQUestionSetController, updateStatusController,
    checkQuestionSetAccessController, getQuestionSetExamsController } from "./questionset.controller.js";

const router = Router();

router.post("/create", authenticate, authorize("ADMIN") , createQuestionSetController)
router.get("/", authenticate, getAllQuestionsetController)
router.get("/:questionSetId/access", authenticate, checkQuestionSetAccessController)
router.get("/:questionSetId/exams", authenticate, getQuestionSetExamsController)
router.get("/:questionSetId", authenticate, getQuestionSetByIdController)
router.patch("/:questionSetId", authenticate, authorize("ADMIN"), updateQuestionsetController)
router.delete("/:questionSetId", authenticate, authorize("ADMIN"), deleteQUestionSetController)
router.patch("/deactivate/:questionSetId", authenticate, authorize("ADMIN"), updateStatusController)

export default router