

import { count, desc, eq } from "drizzle-orm";
import { db } from "../../config/db.js";
import { attempts, exams } from "../../db/schema.js";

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

  const total = Number(countResult.total);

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
