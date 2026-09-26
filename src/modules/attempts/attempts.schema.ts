import { z } from "zod";

export const createAttemptSchema = z.object({
  examId: z
    .string()
    .uuid("Invalid exam ID"),
});

export type CreateAttemptInput =
  z.infer<typeof createAttemptSchema>;