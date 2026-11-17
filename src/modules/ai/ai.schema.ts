import { z } from "zod";

export const generateQuestionsRequestSchema = z.object({
  topic: z.string().trim().min(1).max(200),
  difficulty: z.string().trim().min(1).max(50),
  numberOfQuestions: z.coerce.number().int().min(1).max(20),
});

const generatedQuestionSchema = z.object({
  questionText: z.string().trim().min(1),
  explanation: z.string().trim().min(1),
  options: z
    .array(
      z.object({
        optionText: z.string().trim().min(1),
        isCorrect: z.boolean(),
      }),
    )
    .length(4)
    .refine(
      (options) => options.filter((option) => option.isCorrect).length === 1,
      "Exactly one option must be correct",
    ),
});

export const generatedQuestionsResponseSchema = z.object({
  questions: z.array(generatedQuestionSchema),
});

export type GenerateQuestionsInput = z.infer<
  typeof generateQuestionsRequestSchema
>;
