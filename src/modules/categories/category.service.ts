import { count, desc, eq, ilike } from "drizzle-orm";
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

export async function getAllCategories(
  search?: string,
  page = 1,
  limit = 10,
) {
  const offset = (page - 1) * limit;

  if (search) {
    const filter = ilike(categories.name, `%${search}%`);
    const [categoryRows, countRows] = await Promise.all([
      db
        .select()
        .from(categories)
        .where(filter)
        .orderBy(desc(categories.createdAt))
        .limit(limit)
        .offset(offset),
      db
        .select({ total: count() })
        .from(categories)
        .where(filter),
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

  const [categoryRows, countRows] = await Promise.all([
    db
      .select()
      .from(categories)
      .orderBy(desc(categories.createdAt))
      .limit(limit)
      .offset(offset),
    db.select({ total: count() }).from(categories),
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
      throw new AppError(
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
  let deleted;

  try {
    [deleted] = await db
      .delete(categories)
      .where(eq(categories.id, id))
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
    throw new AppError("Category not found");
  }

  return deleted;
}
