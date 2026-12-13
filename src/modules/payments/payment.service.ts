import type { AccessActor } from "../admin/student-access.service.js";
import { questionSetIdScope } from "../admin/content-access.service.js";
import { and, eq } from "drizzle-orm";
import { db } from "../../config/db.js";

import { payments, purchases, questionSets } from "../../db/index.js";

import type { ConfirmPaymentInput, CreatePaymentInput } from "./payment.schema.js";
import { AppError } from "../../utils/appError.js";

const createPayment  =  async (actor: AccessActor, data: CreatePaymentInput)=>{
    //find purchase belonging to user
    const purchase = await db.query.purchases.findFirst({
        where:  and(
            eq(
                purchases.id, data.purchaseId
            ),
            questionSetIdScope(actor, purchases.questionSetId),
                 eq(purchases.userId, actor.id)
        )
    })

    if(!purchase){
        throw new AppError("Purchase not found", 404)
    }

    //check purchase status

    if (purchase.status !== "PENDING") {
        throw new AppError(
      `Cannot make payment for purchase with status ${purchase.status}`,
      409,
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

//Confirm payment
const confirmPayment = async (actor: AccessActor, data: ConfirmPaymentInput) =>{
    return await db.transaction( async (tx) =>{
       //find payment
        const payment =  await tx.query.payments.findFirst({
            where: eq(
                payments.id, data.paymentId
            )
        });
        if(!payment){
            throw new AppError("Payment not found ", 404)
        }
        //find purchase
         const purchase =
             await tx.query.purchases.findFirst({
               where: and(
                 eq(
                   purchases.id,
                   payment.purchaseId,
                 ),
                 questionSetIdScope(actor, purchases.questionSetId),
                 eq(purchases.userId, actor.id),
               ),
             });
       
           if (!purchase) {
             throw new AppError("Purchase not found", 404);
           }
       
            if (payment.status !== "PENDING") {
              throw new AppError("Payment has already been processed", 409);
            }
    
           const questionSet =
             await tx.query.questionSets.findFirst({
               where: eq(
                 questionSets.id,
                 purchase.questionSetId,
               ),
             });
       
           if (!questionSet) {
             throw new AppError("Question set not found", 404);
           }
       
           const now = new Date();
           const expiresAt = new Date(now);
       
           expiresAt.setDate(
             expiresAt.getDate() +
               questionSet.accessDurationDays,
           );
       
           const [updatedPayment] =
             await tx
               .update(payments)
               .set({
                 transactionId:
                   data.transactionId,
                 status: "SUCCESS",
                 paidAt: now,
                 updatedAt: now,
               })
               .where(
                 eq(
                   payments.id,
                   payment.id,
                 ),
               )
               .returning();
       
           const [updatedPurchase] =
             await tx
               .update(purchases)
               .set({
                 status: "COMPLETED",
                 purchasedAt: now,
                 expiresAt,
                 updatedAt: now,
               })
               .where(
                 eq(
                   purchases.id,
                   purchase.id,
                 ),
               )
               .returning();
       
           return {
             payment: updatedPayment,
             purchase: updatedPurchase,
           };


    })
}
export {createPayment, confirmPayment}