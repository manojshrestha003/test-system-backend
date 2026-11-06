import {and, count, desc, eq, gt, ilike, ne, or, type Update} from "drizzle-orm"
import { db } from "../../config/db.js";
import { questionSets, categories, purchases } from "../../db/index.js";
import { AppError } from "../../utils/appError.js";


import type { CreateQuestionSetInput, UpdateQuestionSetInput } from "./questionSet.schema.js";



const  createQuestionSet = async ( data: CreateQuestionSetInput) =>{
    //check category exists
   const category = await db.query.categories.findFirst({
    where: and (
        eq(categories.id, data.categoryId),
        eq(categories.isActive, true)
    )
   
   })
    if(!category){
        throw new AppError("Category not found")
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
const getAllQuestionSets = async (
  categoryId?: string,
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

    const where = and(...filters);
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

const getQuestionSetById = async (
  questionSetId: string,
) => {
  const questionSet =
    await db.query.questionSets.findFirst({
      where: and(
        eq(questionSets.id, questionSetId),
        eq(questionSets.isActive, true),
      ),
    });

  if (!questionSet) {
    throw new AppError(
      "Question set not found",
    );
  }

  return questionSet;
}


const updateQuestionSet  = async (questionSetId:  string, data: UpdateQuestionSetInput) =>{
     const existingQuestionSet = await db.query.questionSets.findFirst({
      where: eq(questionSets.id, questionSetId)
     })

     if(!existingQuestionSet){
       throw new AppError("Question set not found ");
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
          eq(categories.isActive, true),
        ),
      });

    if (!category) {
      throw new AppError(
        "Category not found or inactive",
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
      .where(
        eq(
          questionSets.id,
          questionSetId,
        ),
      )
      .returning();

  return updatedQuestionSet;


}

//Delete question set
const deleteQuestionSet =  async (id: string) =>{
   const [deleted] = await db
    .delete(questionSets)
    .where(eq(questionSets.id, id))
    .returning();

  if (!deleted) {
    throw new AppError("Question set not found");
  }
  return deleted;

}


const updateStatus  = async (questionSetId: string) =>{
  const [questionSet] = await db
    .update(questionSets)
    .set({
      isActive: false,
      updatedAt: new Date(),
    })
    .where(
      eq(
        questionSets.id,
        questionSetId,
      ),
    )
    .returning();

  if (!questionSet) {
    throw new Error(
      "Question set not found",
    );
  }

  return questionSet;

}

//Check acces to a  particular  question set  for user 

const checkQuestionSetAcces = async (userId: string, questionSetId: string) =>{
  const now  = new Date();

  const purchase = await db.query.purchases.findFirst({
    where: and(
      eq(
        purchases.userId,
        userId,
      ),
      eq(
        purchases.questionSetId,
        questionSetId,
      ),
      eq(
        purchases.status,
        "COMPLETED"
      ),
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