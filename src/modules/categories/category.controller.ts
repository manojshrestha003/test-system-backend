import type { Request, Response } from "express";

import {
  createCategorySchema,
  updateCategorySchema,
  categoryIdSchema,
  categoryQuerySchema,
} from "./category.schema.js";
import {
  createCategory,
  getAllCategories,
  getCategoryById,
  updateCategory,
  deleteCategory,
} from "./category.service.js";

export async function createCategoryController(
  req: Request,
  res: Response,
) {
  const data = createCategorySchema.parse(req.body);

  const category = await createCategory(req.user!, data);

  return res.status(201).json({
    success: true,
    message: "Category created successfully",
    data: { category },
  });
}

export async function getAllCategoriesController(
  req: Request,
  res: Response,
) {
  const { search, page, limit } = categoryQuerySchema.parse(req.query);
  const result = await getAllCategories(req.user!, search, page, limit);

  return res.status(200).json({
    success: true,
    message: "Categories fetched successfully",
    data: result,
  });
}

export async function getCategoryByIdController(
  req: Request,
  res: Response,
) {
  const { id } = categoryIdSchema.parse(req.params);

  const category = await getCategoryById(req.user!, id);

  return res.status(200).json({
    success: true,
    message: "Category fetched successfully",
    data: { category },
  });
}

export async function updateCategoryController(
  req: Request,
  res: Response,
) {
  const { id } = categoryIdSchema.parse(req.params);
  const data = updateCategorySchema.parse(req.body);

  const category = await updateCategory(req.user!, id, data);

  return res.status(200).json({
    success: true,
    message: "Category updated successfully",
    data: { category },
  });
}

export async function deleteCategoryController(
  req: Request,
  res: Response,
) {
  const { id } = categoryIdSchema.parse(req.params);

  const category = await deleteCategory(req.user!, id);

  return res.status(200).json({
    success: true,
    message: "Category deleted successfully",
    data: { category },
  });
}
