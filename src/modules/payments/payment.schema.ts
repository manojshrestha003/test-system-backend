
import {z}  from 'zod'

export const createPaymentSchema = z.object({
    purchaseId: z.string().uuid("Invalid Purchase ID"),

    paymentMethod: z.enum([
    "ESEWA",
    "KHALTI",
    "BANK",
    "OTHER",
  ]),
})

export const confrmPaymentSchema = z.object({
  paymentId: z.string().uuid("Invalid Payment ID"),
  transactionId: z.string().min(1, "Transaction ID is required"),
})

export type CreatePaymentInput = z.infer<typeof createPaymentSchema>;
export type ConfirmPaymentInput = z.infer<typeof confrmPaymentSchema>