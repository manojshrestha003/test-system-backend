import { Router } from "express";

import {
  createCategoryController,
  getAllCategoriesController,
  getCategoryByIdController,
  updateCategoryController,
  deleteCategoryController,
} from "./category.controller.js";
import { authenticate } from "../../middlewares/auth.middleware.js";
import { authorize } from "../../middlewares/authorize.middleware.js";

const router = Router();

router.get("/", authenticate, getAllCategoriesController);
router.get("/:id", authenticate, getCategoryByIdController);
router.post("/", authenticate,  authorize("ADMIN"), createCategoryController);
router.patch("/:id",authenticate, authorize("ADMIN") ,updateCategoryController);
router.delete("/:id", authenticate,  authorize("ADMIN"), deleteCategoryController);

export default router;
