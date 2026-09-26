import { z } from "zod";

export const saveAnswerSchema = z.object({
  selectedOptionId: z
    .string()
    .uuid("Invalid option ID"),
});

export type SaveAnswerInput =
  z.infer<typeof saveAnswerSchema>;