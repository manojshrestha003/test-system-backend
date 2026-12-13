import type { AccessActor } from "../admin/student-access.service.js";
import { categoryOwnerScope, categoryIdScope, readableSetScope } from "../admin/content-access.service.js";
import {and, count, desc, eq, gt, ilike, ne, or} from "drizzle-orm"
import { db } from "../../config/db.js";
import { questionSets, categories, purchases } from "../../db/index.js";
import { AppError } from "../../utils/appError.js";


import type { CreateQuestionSetInput, UpdateQuestionSetInput } from "./questionSet.schema.js";



const  createQuestionSet = async (actor: AccessActor, data: CreateQuestionSetInput) =>{
    //check category exists
   const category = await db.query.categories.findFirst({
    where: and (
        eq(categories.id, data.categoryId),
        categoryOwnerScope(actor),
        eq(categories.isActive, true)
    )
   
   })
    if(!category){
        throw new AppError("Category not found", 404)
    }

    const existingQuestionSet = await  db.query.questionSets.findFirst({
        where: 
          and(
            eq(
                questionSets.categoryId,
                data.categoryId
            ),
            eq(
                questionSets.title,
                data.title
            )
          )
    })

    if(existingQuestionSet){
        throw new AppError("Questionset already exists")
    }

    const [questionSet] = await db.insert(questionSets)
     .values({
        categoryId: data.categoryId,
        title: data.title,
        description: data.description,
        price: data.price,
        currency: data.currency,
        accessDurationDays: data.accessDurationDays
     })
     .returning();

     return questionSet;

}

//Get all questionsets
const getAllQuestionSets = async (actor: AccessActor, categoryId?: string,
  search?: string,
  page = 1,
  limit = 10,
) =>{
    const filters = [eq(questionSets.isActive, true)];

    if (categoryId) {
      filters.push(eq(questionSets.categoryId, categoryId));
    }

    if (search) {
      const searchPattern = `%${search}%`;
      filters.push(
        or(
          ilike(questionSets.title, searchPattern),
          ilike(questionSets.description, searchPattern),
          ilike(categories.name, searchPattern),
        )!,
      );
    }

    const where = and(categoryOwnerScope(actor), ...filters);
    const offset = (page - 1) * limit;
    const [questionSetRows, countRows] = await Promise.all([
      db.select({
        id: questionSets.id,
        categoryId: questionSets.categoryId,
        title: questionSets.title,
        description: questionSets.description,
        price: questionSets.price,
        currency: questionSets.currency,
        accessDurationDays: questionSets.accessDurationDays,
        isActive: questionSets.isActive,
        createdAt: questionSets.createdAt,
        updatedAt: questionSets.updatedAt,
       })
       .from(questionSets)
       .innerJoin(categories, eq(questionSets.categoryId, categories.id))
       .where(where)
       .orderBy(desc(questionSets.createdAt), desc(questionSets.id))
       .limit(limit)
       .offset(offset),
      db
        .select({ total: count() })
        .from(questionSets)
        .innerJoin(categories, eq(questionSets.categoryId, categories.id))
        .where(where),
    ]);

    const total = Number(countRows[0]?.total ?? 0);

    return {
      questionSets: questionSetRows,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };

}

//get questionset by id 

const getQuestionSetById = async (actor: AccessActor, questionSetId: string,
) => {
  const questionSet =
    await db.query.questionSets.findFirst({
      where: and(
        readableSetScope(actor, questionSets.id),
        eq(questionSets.id, questionSetId),
        eq(questionSets.isActive, true),
      ),
    });

  if (!questionSet) {
    throw new AppError("Question set not found", 404);
  }

  return questionSet;
}


const updateQuestionSet  = async (actor: AccessActor, questionSetId:  string, data: UpdateQuestionSetInput) =>{
     const existingQuestionSet = await db.query.questionSets.findFirst({
      where: and(eq(questionSets.id, questionSetId), categoryIdScope(actor, questionSets.categoryId))
     })

     if(!existingQuestionSet){
       throw new AppError("Question set not found", 404);
     }

     // If category is being changed,
  // make sure the new category exists
  if (data.categoryId) {
    const category =
      await db.query.categories.findFirst({
        where: and(
          eq(
            categories.id,
            data.categoryId,
          ),
          categoryOwnerScope(actor),
          eq(categories.isActive, true),
        ),
      });

    if (!category) {
      throw new AppError(
        "Category not found or inactive", 404,
      );
    }
  }

  const categoryId =
    data.categoryId ??
    existingQuestionSet.categoryId;

  const title =
    data.title ??
    existingQuestionSet.title;

  // Check duplicate title
  const duplicate =
    await db.query.questionSets.findFirst({
      where: and(
        eq(
          questionSets.categoryId,
          categoryId,
        ),
        eq(questionSets.title, title),
        ne(
          questionSets.id,
          questionSetId,
        ),
      ),
    });

  if (duplicate) {
    throw new AppError(
      "Question set with this title already exists in this category",
    );
  }

  const [updatedQuestionSet] =
    await db
      .update(questionSets)
      .set({
        ...data,
        updatedAt: new Date(),
      })
      .where(and(eq(questionSets.id, questionSetId), categoryIdScope(actor, questionSets.categoryId)))
      .returning();

  if (!updatedQuestionSet) throw new AppError("Question set not found", 404);
  return updatedQuestionSet;


}

//Delete question set
const deleteQuestionSet =  async (actor: AccessActor, id: string) =>{
   const [deleted] = await db
    .delete(questionSets)
    .where(and(eq(questionSets.id, id), categoryIdScope(actor, questionSets.categoryId)))
    .returning();

  if (!deleted) {
    throw new AppError("Question set not found", 404);
  }
  return deleted;

}


const updateStatus  = async (actor: AccessActor, questionSetId: string) =>{
  const [questionSet] = await db
    .update(questionSets)
    .set({
      isActive: false,
      updatedAt: new Date(),
    })
    .where(and(eq(questionSets.id, questionSetId), categoryIdScope(actor, questionSets.categoryId)))
    .returning();

  if (!questionSet) {
    throw new AppError("Question set not found", 404);
  }

  return questionSet;

}

//Check acces to a  particular  question set  for user 

const checkQuestionSetAcces = async (actor: AccessActor, questionSetId: string) =>{
  const now  = new Date();

  const purchase = await db.query.purchases.findFirst({
    where: and(
      eq(
        purchases.userId,
        actor.id,
      ),
      eq(
        purchases.questionSetId,
        questionSetId,
      ),
      eq(
        purchases.status,
        "COMPLETED"
      ),
      readableSetScope(actor, purchases.questionSetId),
      gt(
        purchases.expiresAt,
        now,
      )

    )
  })
  if (!purchase) {
    return {
      hasAccess: false,
      purchase: null,
    };
  }

  return {
    hasAccess: true,
    purchase,
  };



}


export {createQuestionSet, getAllQuestionSets, getQuestionSetById,
   updateQuestionSet, deleteQuestionSet, updateStatus, checkQuestionSetAcces}