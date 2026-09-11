
import { z } from "zod";

export const createPurchaseSchema = z.object({
  questionSetId: z.string().uuid("Invalid question set ID"),
});

export type CreatePurchaseInput = z.infer<
  typeof createPurchaseSchema
>;