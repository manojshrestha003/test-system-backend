import { eq } from "drizzle-orm";
import { db } from "../../config/db.js";
import { categories } from "../../db/schema.js";
import { AppError } from "../../utils/appError.js";

import type {
  CreateCategoryInput,
  UpdateCategoryInput,
} from "./category.schema.js";

export async function createCategory(
  data: CreateCategoryInput,
) {
  const existingCategory =
    await db.query.categories.findFirst({
      where: eq(categories.name, data.name),
    });

  if (existingCategory) {
    throw new AppError(
      "Category with this name already exists",
    );
  }

  const [category] = await db
    .insert(categories)
    .values({
      name: data.name,
      description: data.description,
    })
    .returning();

  return category;
}

export async function getAllCategories() {
  return db
    .select()
    .from(categories)
    .orderBy(categories.createdAt);
}

export async function getCategoryById(id: string) {
  const category =
    await db.query.categories.findFirst({
      where: eq(categories.id, id),
    });

  if (!category) {
    throw new AppError("Category not found");
  }

  return category;
}

export async function updateCategory(
  id: string,
  data: UpdateCategoryInput,
) {
  const existing =
    await db.query.categories.findFirst({
      where: eq(categories.id, id),
    });

  if (!existing) {
    throw new AppError("Category not found");
  }

  if (data.name && data.name !== existing.name) {
    const nameTaken =
      await db.query.categories.findFirst({
        where: eq(categories.name, data.name),
      });

    if (nameTaken) {
      throw new Error(
        "Category with this name already exists",
      );
    }
  }

  const [updated] = await db
    .update(categories)
    .set({ ...data, updatedAt: new Date() })
    .where(eq(categories.id, id))
    .returning();

  return updated;
}

export async function deleteCategory(id: string) {
  const [deleted] = await db
    .delete(categories)
    .where(eq(categories.id, id))
    .returning();

  if (!deleted) {
    throw new AppError("Category not found");
  }

  return deleted;
}
