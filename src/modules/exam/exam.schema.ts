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

export const examIdParams = z.object({ examId: z.string().uuid("Invalid exam ID") });

export const examListQuerySchema = z.object({
  search: z.string().trim().max(150).optional(),
});

export const updateExamSchema = createExamSchema.partial()
  .extend({ randomizeQuestions: z.boolean().optional() })
  .strict()
  .refine(data => Object.keys(data).length > 0, "Provide at least one exam field");

export type UpdateExamInput = z.infer<typeof updateExamSchema>;
