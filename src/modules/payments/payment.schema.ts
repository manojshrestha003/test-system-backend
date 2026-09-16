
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

export type CreatePaymentInput = z.infer<typeof createPaymentSchema>;