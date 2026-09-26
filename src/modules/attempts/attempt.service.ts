import { and, eq, gt } from "drizzle-orm";

import { db } from "../../config/db.js";
import { AppError } from "../../utils/appError.js";

import {
  exams,
  purchases,
  attempts,
  questions,
  questionOptions,
  attemptAnswers,
} from "../../db/schema.js";
import type { SaveAnswerInput } from "./attempt-answer.schema.js";

export async function createAttempt(
  userId: string,
  examId: string,
) {
  const exam =
    await db.query.exams.findFirst({
      where: and(
        eq(exams.id, examId),
        eq(exams.isActive, true),
      ),
    });

  if (!exam) {
    throw new AppError(
      "Exam not found or inactive",
      404,
    );
  }

  const now = new Date();

  const purchase =
    await db.query.purchases.findFirst({
      where: and(
        eq(
          purchases.userId,
          userId,
        ),
        eq(
          purchases.questionSetId,
          exam.questionSetId,
        ),
        eq(
          purchases.status,
          "COMPLETED",
        ),
        gt(
          purchases.expiresAt,
          now,
        ),
      ),
    });

  if (!purchase) {
    throw new AppError(
      "You do not have access to this question set",
      403,
    );
  }

  const existingAttempt =
    await db.query.attempts.findFirst({
      where: and(
        eq(
          attempts.userId,
          userId,
        ),
        eq(
          attempts.examId,
          examId,
        ),
        eq(
          attempts.status,
          "IN_PROGRESS",
        ),
        gt(
          attempts.endsAt,
          now,
        ),
      ),
    });

  if (existingAttempt) {
    return existingAttempt;
  }

  const endsAt = new Date(now);
  endsAt.setMinutes(
    endsAt.getMinutes() +
      exam.durationMinutes,
  );

  const [attempt] =
    await db
      .insert(attempts)
      .values({
        userId,
        examId,
        startedAt: now,
        endsAt,
        status: "IN_PROGRESS",
      })
      .returning();

  return attempt;
}

export async function getAttempt(
  userId: string,
  attemptId: string,
) {
  const attempt =
    await db.query.attempts.findFirst({
      where: and(
        eq(attempts.id, attemptId),
        eq(attempts.userId, userId),
      ),
    });

  if (!attempt) {
    throw new AppError("Attempt not found", 404);
  }

  if (
    attempt.status === "IN_PROGRESS" &&
    new Date(attempt.endsAt) < new Date()
  ) {
    const [updatedAttempt] =
      await db
        .update(attempts)
        .set({
          status: "EXPIRED",
          updatedAt: new Date(),
        })
        .where(
          and(
            eq(attempts.id, attemptId),
            eq(attempts.userId, userId),
          ),
        )
        .returning();

    return updatedAttempt ?? attempt;
  }

  return attempt;
}

export async function submitAttempt(
  userId: string,
  attemptId: string,
) {
  const attempt =
    await db.query.attempts.findFirst({
      where: and(
        eq(attempts.id, attemptId),
        eq(attempts.userId, userId),
      ),
    });

  if (!attempt) {
    throw new AppError("Attempt not found", 404);
  }

  if (attempt.status !== "IN_PROGRESS") {
    throw new AppError(
      "This attempt cannot be submitted",
      400,
    );
  }

  const now = new Date();
  const status =
    now > new Date(attempt.endsAt)
      ? "EXPIRED"
      : "COMPLETED";

  const [updatedAttempt] =
    await db
      .update(attempts)
      .set({
        status,
        submittedAt: now,
        updatedAt: now,
      })
      .where(
        and(
          eq(attempts.id, attemptId),
          eq(attempts.userId, userId),
        ),
      )
      .returning();

  return updatedAttempt ?? attempt;
}



//attemptes anser 
export async function saveAnswer(
  userId: string,
  attemptId: string,
  questionId: string,
  data: SaveAnswerInput,
) {
  // 1. Find attempt
  const attempt =
    await db.query.attempts.findFirst({
      where: and(
        eq(
          attempts.id,
          attemptId,
        ),
        eq(
          attempts.userId,
          userId,
        ),
      ),
    });

  if (!attempt) {
    throw new Error(
      "Attempt not found",
    );
  }

  // 2. Check attempt status
  if (
    attempt.status !==
    "IN_PROGRESS"
  ) {
    throw new Error(
      "This attempt is no longer active",
    );
  }

  // 3. Check time
  const now = new Date();

  if (now > attempt.endsAt) {
    await db
      .update(attempts)
      .set({
        status: "EXPIRED",
        updatedAt: now,
      })
      .where(
        eq(
          attempts.id,
          attemptId,
        ),
      );

    throw new Error(
      "Exam time has expired",
    );
  }

  // 4. Check question
  const question =
    await db.query.questions.findFirst({
      where: and(
        eq(
          questions.id,
          questionId,
        ),
        eq(
          questions.isActive,
          true,
        ),
      ),
    });

  if (!question) {
    throw new Error(
      "Question not found",
    );
  }

  // 5. Make sure question belongs to this exam
  const exam =
    await db.query.exams.findFirst({
      where: eq(
        exams.id,
        attempt.examId,
      ),
    });

  if (
    !exam ||
    question.questionSetId !==
      exam.questionSetId
  ) {
    throw new Error(
      "Question does not belong to this exam",
    );
  }

  // 6. Check selected option
  const option =
    await db.query.questionOptions.findFirst({
      where: and(
        eq(
          questionOptions.id,
          data.selectedOptionId,
        ),
        eq(
          questionOptions.questionId,
          questionId,
        ),
      ),
    });

  if (!option) {
    throw new Error(
      "Selected option does not belong to this question",
    );
  }

  // 7. Check existing answer
  const existingAnswer =
    await db.query.attemptAnswers.findFirst({
      where: and(
        eq(
          attemptAnswers.attemptId,
          attemptId,
        ),
        eq(
          attemptAnswers.questionId,
          questionId,
        ),
      ),
    });

  // 8. Update existing answer
  if (existingAnswer) {
    const [updatedAnswer] =
      await db
        .update(attemptAnswers)
        .set({
          selectedOptionId:
            data.selectedOptionId,
          answeredAt: now,
          updatedAt: now,
        })
        .where(
          eq(
            attemptAnswers.id,
            existingAnswer.id,
          ),
        )
        .returning();

    return updatedAnswer;
  }

  // 9. Create answer
  const [answer] =
    await db
      .insert(attemptAnswers)
      .values({
        attemptId,
        questionId,
        selectedOptionId:
          data.selectedOptionId,
        answeredAt: now,
      })
      .returning();

  return answer;
}