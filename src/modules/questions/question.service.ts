import { eq } from "drizzle-orm";

import { db } from "../../config/db.js";
import {
  questionOptions,
  questions,
  questionSets,
} from "../../db/schema.js";

import type { CreateQuestionInput } from "./question.schema.js";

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