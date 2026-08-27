import {and, eq, ne} from "drizzle-orm"
import { db } from "../../config/db.js";
import { questionSets, categories } from "../../db/schema.js";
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
const getAllQuestionSets = async () =>{
    return  await 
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
       .where(eq(questionSets.isActive, true))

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
export {createQuestionSet, getAllQuestionSets, getQuestionSetById }