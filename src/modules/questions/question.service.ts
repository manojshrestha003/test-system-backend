import { asc, eq } from "drizzle-orm";

import { db } from "../../config/db.js";
import {
  questionOptions,
  questions,
  questionSets,
} from "../../db/schema.js";

import type { CreateQuestionInput, UpdateQuestionInput } from "./question.schema.js";

export async function createQuestion(
  data: CreateQuestionInput,
) {
  const questionSet =
    await db.query.questionSets.findFirst({
      where: eq(
        questionSets.id,
        data.questionSetId,
      ),
    });

  if (!questionSet) {
    throw new Error("Question set not found");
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
const getQuestionSetByQuestionSet = async ( questionSetId:  string)=>{
  const questionList = await db.query.questions.findMany({
        where: eq(
            questions.questionSetId,
            questionSetId
        ),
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


const getQuestionById = async(questionId: string) =>{
    const question =
    await db.query.questions.findFirst({
      where: eq(questions.id, questionId),

      with: {
        options: {
          orderBy: asc(
            questionOptions.optionOrder,
          ),
        },
      },
    });

  if (!question) {
    throw new Error("Question not found");
  }

  return question;

}


const updateQuestion = async (questionId: string, data: UpdateQuestionInput) =>{
    const existingQuestion =
    await db.query.questions.findFirst({
      where: eq(
        questions.id,
        questionId,
      ),
    });

  if (!existingQuestion) {
    throw new Error("Question not found");
  }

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
          eq(
            questions.id,
            questionId,
          ),
        )
        .returning();

    if (!updatedQuestion) {
      throw new Error("Question could not be updated");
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

  return getQuestionById(questionId);

}



//Deactivate
const deactivateQuestion =  async (questionId: string) =>{
    const [question] = await db
    .update(questions)
    .set({
      isActive: false,
      updatedAt: new Date(),
    })
    .where(
      eq(
        questions.id,
        questionId,
      ),
    )
    .returning();

  if (!question) {
    throw new Error(
      "Question not found",
    );
  }

  return question;

}


export {getQuestionSetByQuestionSet, getQuestionById, updateQuestion, deactivateQuestion}