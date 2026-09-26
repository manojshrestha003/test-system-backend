import { z } from "zod";

const decimalAmountSchema = z
  .union([
    z.string().regex(/^\d+(\.\d{1,2})?$/, "Invalid amount"),
    z
      .number()
      .finite()
      .nonnegative("Amount must be zero or greater"),
  ])
  .transform((value) => String(value));

export const createExamSchema = z.object({
  questionSetId: z
    .string()
    .uuid("Invalid question set ID"),

  title: z
    .string()
    .min(1, "Title is required")
    .max(150),

  description: z
    .string()
    .optional(),

  durationMinutes: z
    .number()
    .int()
    .positive(),

  totalQuestions: z
    .number()
    .int()
    .positive(),

  totalMarks: decimalAmountSchema,

  passingMarks: decimalAmountSchema,

  randomizeQuestions: z
    .boolean()
    .default(false),
});

export type CreateExamInput =
  z.infer<typeof createExamSchema>;