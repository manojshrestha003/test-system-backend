import { and, eq } from "drizzle-orm";
import { db } from "../../config/db.js";

import { payments, purchases } from "../../db/schema.js";

import type { CreatePaymentInput } from "./payment.schema.js";
import { AppError } from "../../utils/appError.js";

const createPayment  =  async (userId: string, data: CreatePaymentInput)=>{
    //find purchase belonging to user
    const purchase = await db.query.purchases.findFirst({
        where:  and(
            eq(
                purchases.id, data.purchaseId
            ),
            eq(
                purchases.userId,
                userId
            )
        )
    })

    if(!purchase){
        throw new AppError("Purchase not found")
    }

    //check purchase status

    if (purchase.status !== "PENDING") {
        throw new AppError(
      `Cannot make payment for purchase with status ${purchase.status}`,
    );
    }

    const existingPayment = await db.query.payments.findFirst({
        where: and(
            eq(
                payments.purchaseId,
                purchase.id
            ),
            eq(
                payments.status,
                "PENDING"
            )
        )
    })

    if(existingPayment){
        return existingPayment;
    }

    //create payment

    const [payment] = await db.insert(payments)
       .values({
        purchaseId: purchase.id,
        amount: purchase.amount,
        currency: purchase.currency,
        paymentMethod: data.paymentMethod,
        status: "PENDING"
       })
       .returning();

    return payment;

}
export {createPayment}