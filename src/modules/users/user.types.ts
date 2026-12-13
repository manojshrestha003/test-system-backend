import {z} from 'zod'
import { loginSchema, updateUserSchema, updateUserStatusSchema } from "./user.schema.js";
export type UserRole = "SUPER_ADMIN" | "ADMIN" | "STUDENT";

export type UserStatus =
  | "ACTIVE"
  | "INACTIVE"
  | "SUSPENDED";
  
 export  interface CreateUserInput {
  name: string;
  email: string;
  passwordHash: string;
}

export type LoginInput = z.infer<typeof loginSchema>

export type UpdateUserInput = z.infer<typeof updateUserSchema>

export type UpdateUserStatusInput = z.infer<typeof updateUserStatusSchema>