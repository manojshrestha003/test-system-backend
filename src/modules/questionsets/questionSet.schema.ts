import { z } from "zod";

export const createQuestionSetSchema = z.object({
  categoryId: z
    .string()
    .uuid("Invalid category ID"),

  title: z
    .string()
    .trim()
    .min(2, "Title must contain at least 2 characters")
    .max(150),

  description: z
    .string()
    .trim()
    .max(1000)
    .optional(),

  price: z
    .string()
    .regex(
      /^\d+(\.\d{1,2})?$/,
      "Price must be a valid amount",
    ),

  currency: z
    .string()
    .length(3)
    .default("NPR"),

  accessDurationDays: z
    .number()
    .int()
    .positive("Access duration must be greater than 0"),
});

export const updateQuestionSetSchema = z.object({
  categoryId: z
    .string()
    .uuid("Invalid category ID")
    .optional(),

  title: z
    .string()
    .trim()
    .min(2)
    .max(150)
    .optional(),

  description: z
    .string()
    .trim()
    .max(1000)
    .optional(),

  price: z
    .string()
    .regex(
      /^\d+(\.\d{1,2})?$/,
      "Price must be a valid amount",
    )
    .optional(),

  currency: z
    .string()
    .length(3)
    .optional(),

  accessDurationDays: z
    .number()
    .int()
    .positive()
    .optional(),
});

export const questionSetIdParamSchema = z.object({
  questionSetId: z.string().uuid(),
});

export const questionSetListQuerySchema = z.object({
  categoryId: z.string().uuid().optional(),
  search: z.string().trim().min(1).max(150).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
});

export type CreateQuestionSetInput =
  z.infer<typeof createQuestionSetSchema>;

export type UpdateQuestionSetInput =
  z.infer<typeof updateQuestionSetSchema>;