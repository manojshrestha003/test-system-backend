import { z } from "zod";

const passwordSchema = z
  .string()
  .min(8, "Password must contain at least 8 characters")
  .max(100)
  .refine(
    (password) => Buffer.byteLength(password, "utf8") <= 72,
    "Password must not exceed 72 UTF-8 bytes",
  );

export const createUserSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Name must contain at least 2 characters")
    .max(100),

  email: z
    .string()
    .trim()
    .email("Invalid email address")
    .transform((email) => email.toLowerCase()),

  password: passwordSchema,
});

export const updateUserSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2)
    .max(100)
    .optional(),

  email: z
    .string()
    .trim()
    .email()
    .transform((email) => email.toLowerCase())
    .optional(),

  phone: z
    .string()
    .trim()
    .min(7, "Phone must contain at least 7 characters")
    .max(15, "Phone must contain at most 15 characters")
    .optional(),
});

export const userIdSchema = z.object({
  id: z.string().uuid(),
});

export const updateUserStatusSchema = z.object({
  status: z.enum(["ACTIVE", "INACTIVE", "SUSPENDED"]),
});

export const updateUserRoleSchema = z.object({
  role: z.enum(["SUPER_ADMIN", "ADMIN", "STUDENT"]),
});

export const verifyEmailSchema = z.object({
  invitationToken: z.string().regex(/^[a-f0-9]{64}$/).optional(),
  email: z
    .string()
    .trim()
    .email("Invalid email address")
    .transform((email) => email.toLowerCase()),

  otp: z.string().trim().min(6, "OTP must be at least 6 characters").max(6, "OTP must be at most 6 characters"),
});


export const loginSchema  = z.object({
  email: z
   .string()
   .trim()
   .email("Invalid Email address")
   .transform((email)=> email.toLowerCase()),

  password: z
    .string()
    .min(1, "password is required")
    .refine(
      (password) => Buffer.byteLength(password, "utf8") <= 72,
      "Password must not exceed 72 UTF-8 bytes",
    ),
})

export const forgotPasswordSchema = z.object({
  email: z
    .string()
    .trim()
    .email("Invalid email address")
    .transform((email) => email.toLowerCase()),
});

export const resetPasswordSchema = z.object({
  email: z
    .string()
    .trim()
    .email("Invalid email address")
    .transform((email) => email.toLowerCase()),

  otp: z
    .string()
    .trim()
    .min(6, "OTP must be at least 6 characters")
    .max(6, "OTP must be at most 6 characters"),

  newPassword: passwordSchema,
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Current password is required"),

  newPassword: passwordSchema,
});