import type { AccessActor } from "../admin/student-access.service.js";
import { readableSetScope, categoryIdScope, questionSetIdScope } from "../admin/content-access.service.js";
import { AppError } from "../../utils/appError.js";
import { and, asc, eq } from "drizzle-orm";

import { db } from "../../config/db.js";
import {
  questionOptions,
  questions,
  questionSets,
} from "../../db/index.js";

import type { CreateQuestionInput, UpdateQuestionInput } from "./question.schema.js";

export async function createQuestion(actor: AccessActor, data: CreateQuestionInput) {
  const questionSet =
    await db.query.questionSets.findFirst({
      where: and(eq(questionSets.id, data.questionSetId), categoryIdScope(actor, questionSets.categoryId)),
    });

  if (!questionSet) {
    throw new AppError("Question set not found", 404);
  }

  if (!questionSet.isActive) {
    throw new Error(
      "Cannot add question to an inactive question set",
    );
  }

  const result = await db.transaction(
    async (tx) => {
      const [question] = await tx
        .insert(questions)
        .values({
          questionSetId: data.questionSetId,
          questionText: data.questionText,
          imageUrl: data.imageUrl ?? null,
          explanation: data.explanation,
          marks: data.marks,
          questionOrder: data.questionOrder,
        })
        .returning();

      if (!question) {
        throw new Error("Question could not be created");
      }

      const options = await tx
        .insert(questionOptions)
        .values(
          data.options.map((option) => ({
            questionId: question.id,
            optionText: option.optionText,
            isCorrect: option.isCorrect,
            optionOrder: option.optionOrder,
          })),
        )
        .returning();

      return {
        question,
        options,
      };
    },
  );

  return result;
}

//get questions by question set 
const getQuestionSetByQuestionSet = async (actor: AccessActor, questionSetId:  string)=>{
  const questionList = await db.query.questions.findMany({
        where: and(eq(questions.questionSetId, questionSetId), readableSetScope(actor, questions.questionSetId)),
        with: {
            options: {
                orderBy: asc(
                    questionOptions.optionOrder
                ),
            },
        },
        orderBy: asc(questions.questionOrder)
    });

    return questionList;
}


const getQuestionById = async(actor: AccessActor, questionId: string) =>{
    const question =
    await db.query.questions.findFirst({
      where: and(eq(questions.id, questionId), readableSetScope(actor, questions.questionSetId)),

      with: {
        options: {
          orderBy: asc(
            questionOptions.optionOrder,
          ),
        },
      },
    });

  if (!question) {
    throw new AppError("Question not found", 404);
  }

  return question;

}


const updateQuestion = async (actor: AccessActor, questionId: string, data: UpdateQuestionInput) =>{
  await db.transaction(async (tx) => {
    const questionUpdates = {
      ...(data.questionText !== undefined && {
        questionText: data.questionText,
      }),
      ...(data.imageUrl !== undefined && {
        imageUrl: data.imageUrl,
      }),
      ...(data.explanation !== undefined && {
        explanation: data.explanation,
      }),
      ...(data.marks !== undefined && {
        marks: data.marks,
      }),
      ...(data.questionOrder !== undefined && {
        questionOrder: data.questionOrder,
      }),
      updatedAt: new Date(),
    };

    const [updatedQuestion] =
      await tx
        .update(questions)
        .set(questionUpdates)
        .where(
          and(eq(questions.id, questionId), questionSetIdScope(actor, questions.questionSetId)),
        )
        .returning();

    if (!updatedQuestion) {
      throw new AppError("Question not found", 404);
    }

    // Replace options if provided
    if (data.options) {
      await tx
        .delete(questionOptions)
        .where(
          eq(
            questionOptions.questionId,
            questionId,
          ),
        );

      await tx
        .insert(questionOptions)
        .values(
          data.options.map((option) => ({
            questionId,
            optionText:
              option.optionText,
            isCorrect:
              option.isCorrect,
            optionOrder:
              option.optionOrder,
          })),
        );
    }

  });

  return getQuestionById(actor, questionId);

}



//Deactivate
const deactivateQuestion =  async (actor: AccessActor, questionId: string) =>{
    const [question] = await db
    .update(questions)
    .set({
      isActive: false,
      updatedAt: new Date(),
    })
    .where(
      and(eq(questions.id, questionId), questionSetIdScope(actor, questions.questionSetId)),
    )
    .returning();

  if (!question) {
    throw new AppError("Question not found", 404);
  }

  return question;

}


export {getQuestionSetByQuestionSet, getQuestionById, updateQuestion, deactivateQuestion}