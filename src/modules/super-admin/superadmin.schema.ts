import z from "zod";
import { createUserSchema } from "../users/user.schema.js";

export const acceptSchema = createUserSchema.pick({ name: true, password: true }).extend({
  token: z.string().regex(/^[a-f0-9]{64}$/),
}).strict();

export const emailSchema = z.string().trim().email().max(255).toLowerCase();