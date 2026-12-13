import type { AccessActor } from "../admin/student-access.service.js";
import { examScope, examIdScope, readableSetScope } from "../admin/content-access.service.js";
import { and, eq, gt, count, desc } from "drizzle-orm";
import { db } from "../../config/db.js";
import { AppError } from "../../utils/appError.js";

import {
  exams,
  purchases,
  attempts,
  questions,
  questionOptions,
  attemptAnswers,
  notifications,
} from "../../db/index.js";
import type { SaveAnswerInput } from "./attempt-answer.schema.js";

export async function createAttempt(
  actor: AccessActor,
  examId: string,
) {
  const userId = actor.id;
  const exam =
    await db.query.exams.findFirst({
      where: and(
        examScope(actor),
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
        examIdScope(actor, attempts.examId),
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
  actor: AccessActor,
  attemptId: string,
) {
  const userId = actor.id;
  const attempt =
    await db.query.attempts.findFirst({
      where: and(
        eq(attempts.id, attemptId),
        eq(attempts.userId, userId),
        examIdScope(actor, attempts.examId),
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
            examIdScope(actor, attempts.examId),
          ),
        )
        .returning();

    return withAnswers(updatedAttempt ?? attempt);
  }

  return withAnswers(attempt);
}

//Return the attempt together with the answers already saved for it so an
//interrupted exam can be resumed in the client.
async function withAnswers<T extends typeof attempts.$inferSelect>(
  attempt: T,
) {
  const answers = await db.query.attemptAnswers.findMany({
    where: eq(attemptAnswers.attemptId, attempt.id),
  });

  return {
    ...attempt,
    answers: answers.map((answer) => ({
      questionId: answer.questionId,
      selectedOptionId: answer.selectedOptionId,
      answeredAt: answer.answeredAt,
    })),
  };
}

export async function submitAttempt(
  actor: AccessActor,
  attemptId: string,
) {
  const userId = actor.id;
  const attempt =
    await db.query.attempts.findFirst({
      where: and(
        eq(attempts.id, attemptId),
        eq(attempts.userId, userId),
        examIdScope(actor, attempts.examId),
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

  const exam =
    await db.query.exams.findFirst({
      where: eq(exams.id, attempt.examId),
    });

  if (!exam) {
    throw new AppError("Exam not found", 404);
  }

  //Grade every saved answer against the correct option for its question.
  const { score, correctCount, answeredCount } =
    await gradeAttempt(attemptId);

  const now = new Date();
  const status =
    now > new Date(attempt.endsAt)
      ? "EXPIRED"
      : "COMPLETED";

  const finalAttempt = await db.transaction(async (tx) => {
    const [updatedAttempt] = await tx
      .update(attempts)
      .set({
        status,
        score: String(score),
        submittedAt: now,
        updatedAt: now,
      })
      .where(
        and(
          eq(attempts.id, attemptId),
          eq(attempts.userId, userId),
          examIdScope(actor, attempts.examId),
          eq(attempts.status, "IN_PROGRESS"),
        ),
      )
      .returning();

    if (!updatedAttempt) {
      throw new AppError(
        "This attempt cannot be submitted",
        409,
      );
    }

    await tx.insert(notifications).values({
      userId,
      type: "EXAM_RESULT",
      title: "Your exam result is ready",
      message: `Your result for ${exam.title} is available.`,
      data: { attemptId },
    });

    return updatedAttempt;
  });

  return {
    attempt: finalAttempt,
    result: {
      score,
      totalMarks: exam.totalMarks,
      passingMarks: exam.passingMarks,
      passed: score >= Number(exam.passingMarks),
      correctCount,
      answeredCount,
      totalQuestions: exam.totalQuestions,
      status: finalAttempt.status,
    },
  };
}

//Score an attempt by comparing each saved answer with the correct option.
async function gradeAttempt(attemptId: string) {
  const graded = await db
    .select({
      marks: questions.marks,
      isCorrect: questionOptions.isCorrect,
    })
    .from(attemptAnswers)
    .innerJoin(
      questions,
      eq(attemptAnswers.questionId, questions.id),
    )
    .leftJoin(
      questionOptions,
      eq(
        attemptAnswers.selectedOptionId,
        questionOptions.id,
      ),
    )
    .where(eq(attemptAnswers.attemptId, attemptId));

  return {
    score: graded.reduce(
      (total, row) => total + (row.isCorrect ? Number(row.marks) : 0),
      0,
    ),
    correctCount: graded.filter((row) => row.isCorrect).length,
    answeredCount: graded.length,
  };
}

//Result breakdown for an already submitted attempt, so the client can rebuild
export async function getAttemptResult(
  actor: AccessActor,
  userId: string,
  attemptId: string,
) {
  const attempt = await db.query.attempts.findFirst({
    where: and(
      eq(attempts.id, attemptId),
      eq(attempts.userId, userId),
      examIdScope(actor, attempts.examId),
    ),
  });

  if (!attempt) {
    throw new AppError("Attempt not found", 404);
  }

  if(attempt.status === "IN_PROGRESS"){
    throw new AppError(
      "You must complete exam before viewing result"
    )
  }

  const exam = await db.query.exams.findFirst({
    where: eq(exams.id, attempt.examId),
  });

  if (!exam) {
    throw new AppError("Exam not found", 404);
  }

  const { score, correctCount, answeredCount } =
    await gradeAttempt(attemptId);

  const totalMarks = Number(exam.totalMarks);

  const percentage =
    totalMarks > 0
      ? Number(((score / totalMarks) * 100).toFixed(2))
      : 0;

  return {
    attempt,
    result: {
      score,
      totalMarks,
      percentage,
      passingMarks: exam.passingMarks,
      passed: score >= Number(exam.passingMarks),
      correctCount,
      answeredCount,
      totalQuestions: exam.totalQuestions,
      status: attempt.status,
    },
    exam: {
      id: exam.id,
      title: exam.title,
      durationMinutes: exam.durationMinutes,
    },
  };
}




//attemptes anser 
export async function saveAnswer(
  actor: AccessActor,
  attemptId: string,
  questionId: string,
  data: SaveAnswerInput,
) {
  const userId = actor.id;
  //  Find attempt
  const attempt =
    await db.query.attempts.findFirst({
      where: and(
        examIdScope(actor, attempts.examId),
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
    throw new AppError("Attempt not found", 404);
  }

  // Check attempt status
  if (
    attempt.status !==
    "IN_PROGRESS"
  ) {
    throw new AppError(
      "This attempt is no longer active",
      409,
    );
  }

  //  Check time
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

    throw new AppError(
      "Exam time has expired",
      409,
    );
  }

  // Check question
  const question =
    await db.query.questions.findFirst({
      where: and(
        eq(
          questions.id,
          questionId,
        ),
        readableSetScope(actor, questions.questionSetId),
        eq(
          questions.isActive,
          true,
        ),
      ),
    });

  if (!question) {
    throw new AppError("Question not found", 404);
  }

  //  Make sure question belongs to this exam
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
    throw new AppError(
      "Question does not belong to this exam",
      400,
    );
  }

  //  Check selected option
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
    throw new AppError(
      "Selected option does not belong to this question",
      400,
    );
  }

  // Check existing answer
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

  // Update existing answer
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

  //  Create answer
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

//get my   attempts 
export async function getMyAttempts(
  userId: string,
  page: number,
  limit: number,
) {
  const offset = (page - 1) * limit;

  // Count this student's total attempts.
  const [countResult] = await db
    .select({ total: count() })
    .from(attempts)
    .where(eq(attempts.userId, userId));

  // Fetch the attempts and their associated exam titles.
  const rows = await db
    .select({
      attemptId: attempts.id,
      examId: exams.id,
      examTitle: exams.title,
      status: attempts.status,
      score: attempts.score,
      startedAt: attempts.startedAt,
      endsAt: attempts.endsAt,
      submittedAt: attempts.submittedAt,
    })
    .from(attempts)
    .innerJoin(exams, eq(attempts.examId, exams.id))
    .where(eq(attempts.userId, userId))
    .orderBy(desc(attempts.startedAt))
    .limit(limit)
    .offset(offset);

  const total = Number(countResult?.total ?? 0);

  return {
    attempts: rows,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
}
