import { z } from "zod";

const questionOptionSchema = z.object({
  optionText: z
    .string()
    .trim()
    .min(1, "Option cannot be empty")
    .max(500),

  isCorrect: z.boolean(),

  optionOrder: z
    .number()
    .int()
    .positive(),
});

export const createQuestionSchema =
  z.object({
    questionSetId: z
      .string()
      .uuid("Invalid question set ID"),

    questionText: z
      .string()
      .trim()
      .min(
        1,
        "Question cannot be empty",
      ),

    imageUrl: z
      .string()
      .url("Invalid image URL")
      .nullable()
      .optional(),

    explanation: z
      .string()
      .trim()
      .max(2000)
      .optional(),

    marks: z
      .string()
      .regex(
        /^\d+(\.\d{1,2})?$/,
        "Invalid marks",
      )
      .default("1.00"),

    questionOrder: z
      .number()
      .int()
      .positive(),

    options: z
      .array(questionOptionSchema)
      .min(
        2,
        "At least 2 options are required",
      ),
  })
  .superRefine((data, ctx) => {
    const correctOptions =
      data.options.filter(
        (option) => option.isCorrect,
      );

    if (correctOptions.length !== 1) {
      ctx.addIssue({
        code: "custom",
        path: ["options"],
        message:
          "Exactly one option must be correct",
      });
    }
  });

export type CreateQuestionInput =
  z.infer<
    typeof createQuestionSchema
  >;