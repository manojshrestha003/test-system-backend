import { categoryIdScope, questionSetIdScope } from "../admin/content-access.service.js";
import { and, desc, eq } from "drizzle-orm";

import { db } from "../../config/db.js";

import { purchases, questionSets } from "../../db/index.js";
import type { CreatePurchaseInput } from "./purchase.schema.js";
import { AppError } from "../../utils/appError.js";
import {
    getStudentScope,
    type AccessActor,
} from "../admin/student-access.service.js";

const createPurchase = async (actor: AccessActor, data: CreatePurchaseInput) => {
    const questionSet = await db.query.questionSets.findFirst({
        where: and(
            eq(questionSets.id, data.questionSetId),
            categoryIdScope(actor, questionSets.categoryId),
            eq(questionSets.isActive, true)
        )
    }) 
    if(!questionSet){
        throw new AppError("Question set not found or inactive", 404)
    }  
    const existingPruchase = await db.query.purchases.findFirst({
        where: and(
            eq(purchases.userId,  actor.id),
            eq(purchases.questionSetId, data.questionSetId),
            eq(purchases.status, "COMPLETED")
        )
    })

    if(existingPruchase && existingPruchase.expiresAt && existingPruchase.expiresAt > new Date()){
        throw new AppError("You already have access to this question set", 409)
    }

    const pendingPurchases = await db.query.purchases.findFirst({
        where: and(
            eq(purchases.userId, actor.id),
            eq(purchases.questionSetId, data.questionSetId),
            eq(purchases.status, "PENDING")
        )
    })

    if(pendingPurchases){
                return { purchase: pendingPurchases, created: false };
    }
        try {
            const [purchase] = await db
                .insert(purchases)
                .values({
                    userId: actor.id,
                    questionSetId: data.questionSetId,
                    amount: questionSet.price,
                    currency: questionSet.currency,
                    status: "PENDING",
                })
                .returning();

            return { purchase, created: true };
        } catch (error: unknown) {
            if (!isUniqueViolation(error)) {
                throw error;
            }

            const purchase = await db.query.purchases.findFirst({
                where: and(
                    eq(purchases.userId, actor.id),
                    eq(purchases.questionSetId, data.questionSetId),
                    eq(purchases.status, "PENDING"),
                ),
            });

            if (!purchase) {
                throw error;
            }

            return { purchase, created: false };
        }
}

const isUniqueViolation = (error: unknown): boolean => {
    return (
        typeof error === "object" &&
        error !== null &&
        "code" in error &&
        error.code === "23505"
    );
};



//Get all  purchases (Admin Only)
const getAllPurchases = async (actor: AccessActor) => {
    if (actor.role !== "ADMIN" && actor.role !== "SUPER_ADMIN") {
        throw new AppError("You do not have permission to list purchases", 403);
    }

    return db.query.purchases.findMany({
        where: and(getStudentScope(actor, purchases.userId), questionSetIdScope(actor, purchases.questionSetId)),
        orderBy: desc(purchases.createdAt),
    });
}

//Get all purchases made by the authenticated user, with the question set inlined
const getPurchasesByUser = async (actor: AccessActor) => {
    return db.query.purchases.findMany({
        where: and(eq(purchases.userId, actor.id), actor.role === "ADMIN" ? questionSetIdScope(actor, purchases.questionSetId) : undefined),
        orderBy: desc(purchases.createdAt),
        with: { questionSet: true },
    });
}

export {createPurchase, getAllPurchases, getPurchasesByUser}
