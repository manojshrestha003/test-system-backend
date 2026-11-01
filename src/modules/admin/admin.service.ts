import { db } from "../../config/db.js";
import { questionSets , users,
  questions,
  exams,
  purchases,
  attempts, } from "../../db/index.js";
import { count, eq } from "drizzle-orm";


const getDashboardOverview = async () =>{
    const [
    totalUsers,
    totalQuestionSets,
    totalQuestions,
    totalExams,
    totalPurchases,
    completedPurchases,
    totalAttempts,
    completedAttempts,
  ] = await Promise.all([
    db.select({ count: count() }).from(users),

    db.select({ count: count() }).from(questionSets),

    db.select({ count: count() }).from(questions),

    db.select({ count: count() }).from(exams),

    db.select({ count: count() }).from(purchases),

    db
      .select({ count: count() })
      .from(purchases)
      .where(eq(purchases.status, "COMPLETED")),

    db.select({ count: count() }).from(attempts),

    db
      .select({ count: count() })
      .from(attempts)
      .where(eq(attempts.status, "COMPLETED")),
  ]);

  return {
    users: {
      total: totalUsers[0]?.count,
    },
    questionSets: {
      total: totalQuestionSets[0]?.count,
    },
    questions: {
      total: totalQuestions[0]?.count,
    },
    exams: {
      total: totalExams[0]?.count,
    },
    purchases: {
      total: totalPurchases[0]?.count,
      completed: completedPurchases[0]?.count,
    },
    attempts: {
      total: totalAttempts[0]?.count,
      completed: completedAttempts[0]?.count,
    },
  };

}

export { getDashboardOverview }