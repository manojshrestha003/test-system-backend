import type { AccessActor } from "../admin/student-access.service.js";
import { categoryOwnerScope } from "../admin/content-access.service.js";
import { and, count, desc, eq, ilike } from "drizzle-orm";
import { db } from "../../config/db.js";
import { categories } from "../../db/index.js";
import { AppError } from "../../utils/appError.js";

import type {
  CreateCategoryInput,
  UpdateCategoryInput,
} from "./category.schema.js";

export async function createCategory(
  actor: AccessActor,
  data: CreateCategoryInput,
) {
  const existingCategory =
    await db.query.categories.findFirst({
      where: and(eq(categories.ownerId, actor.id), eq(categories.name, data.name)),
    });

  if (existingCategory) {
    throw new AppError(
      "Category with this name already exists",
    );
  }

  const [category] = await db
    .insert(categories)
    .values({
      ownerId: actor.id,
      name: data.name,
      description: data.description,
    })
    .returning();

  return category;
}

export async function getAllCategories(
  actor: AccessActor,
  search?: string,
  page = 1,
  limit = 10,
) {
  const offset = (page - 1) * limit;

  const filter = and(categoryOwnerScope(actor), search ? ilike(categories.name, `%${search}%`) : undefined);

  const [categoryRows, countRows] = await Promise.all([
    db
      .select()
      .from(categories)
      .where(filter)
      .orderBy(desc(categories.createdAt))
      .limit(limit)
      .offset(offset),
    db.select({ total: count() }).from(categories).where(filter),
  ]);

  const total = Number(countRows[0]?.total ?? 0);

  return {
    categories: categoryRows,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
}

export async function getCategoryById(actor: AccessActor, id: string) {
  const category =
    await db.query.categories.findFirst({
      where: and(eq(categories.id, id), categoryOwnerScope(actor)),
    });

  if (!category) {
    throw new AppError("Category not found", 404);
  }

  return category;
}

export async function updateCategory(
  actor: AccessActor,
  id: string,
  data: UpdateCategoryInput,
) {
  const existing =
    await db.query.categories.findFirst({
      where: and(eq(categories.id, id), categoryOwnerScope(actor)),
    });

  if (!existing) {
    throw new AppError("Category not found", 404);
  }

  if (data.name && data.name !== existing.name) {
    const nameTaken = existing.ownerId && await db.query.categories.findFirst({
      where: and(eq(categories.ownerId, existing.ownerId), eq(categories.name, data.name)),
    });
    if (nameTaken) throw new AppError("Category with this name already exists", 409);
  }

  const [updated] = await db
    .update(categories)
    .set({ ...data, updatedAt: new Date() })
    .where(and(eq(categories.id, id), categoryOwnerScope(actor)))
    .returning();

  if (!updated) throw new AppError("Category not found", 404);
  return updated;
}

export async function deleteCategory(actor: AccessActor, id: string) {
  let deleted;

  try {
    [deleted] = await db
      .delete(categories)
      .where(and(eq(categories.id, id), categoryOwnerScope(actor)))
      .returning();
  } catch (error) {
    const errorCode =
      typeof error === "object" && error !== null && "code" in error
        ? error.code
        : typeof error === "object" &&
            error !== null &&
            "cause" in error &&
            typeof error.cause === "object" &&
            error.cause !== null &&
            "code" in error.cause
          ? error.cause.code
          : undefined;

    if (errorCode === "23503") {
      throw new AppError(
        "Category cannot be deleted because it is used by one or more question sets",
        409,
      );
    }

    throw error;
  }

  if (!deleted) {
    throw new AppError("Category not found", 404);
  }

  return deleted;
}
