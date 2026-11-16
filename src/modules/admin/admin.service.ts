import { db } from "../../config/db.js";
import { questionSets , users,
  questions,
  exams,
  purchases,
  attempts, } from "../../db/index.js";
import { count, eq , sql , desc, sum} from "drizzle-orm";
import { payments } from "../../db/index.js";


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

const getRevenueStatistics = async () =>{
  const totalRevenue = await db
    .select({
      currency: payments.currency,
      amount: sum(payments.amount),
    })
    .from(payments)
    .where(eq(payments.status, "SUCCESS"))
    .groupBy(payments.currency);

  //Total successful payments
  const totalPayments = await db
    .select({
      total: count(),
    })
    .from(payments)
    .where(eq(payments.status, "SUCCESS"));

  //Monthly revenue grouped by currency
  const month = sql<string>`to_char(${payments.paidAt}, 'YYYY-MM')`;

  const monthlyRevenue = await db
    .select({
      month,
      currency: payments.currency,
      revenue: sum(payments.amount),
    })
    .from(payments)
    .where(eq(payments.status, "SUCCESS"))
    .groupBy(month, payments.currency)
    .orderBy(month);

  return {
    totalRevenue: totalRevenue.map((item) => ({
      currency: item.currency,
      amount: Number(item.amount ?? 0),
    })),

    totalSuccessfulPayments: totalPayments[0]?.total,

    monthlyRevenue: monthlyRevenue.map((item) => ({
      month: item.month,
      currency: item.currency,
      revenue: Number(item.revenue ?? 0),
    })),
  };
}

//GET recent purchases 
const getRecentPurchases = async (page =1, limit =10) =>{
  const offset = (page - 1) * limit;

  const data = await db.query.purchases.findMany({
    limit,
    offset,
    orderBy: [desc(purchases.createdAt)],
    with: {
      user: {
        columns: {
          id: true,
          name: true,
          email: true,
        },
      },
      questionSet: {
        columns: {
          id: true,
          title: true,
        },
      },
    },
  });

  return {
    data,
    pagination: {
      page,
      limit,
      count: data.length,
    },
  };

}

//get recent attempts 
const getRecentAttempts  = async (page =1 , limit =10) =>{
    const offset = (page - 1) * limit;

  const [data, totalResult] = await Promise.all([
    db.query.attempts.findMany({
      limit,
      offset,
      orderBy: [desc(attempts.createdAt)],
      with: {
        user: {
          columns: {
            id: true,
            name: true,
            email: true,
          },
        },
        exam: {
          columns: {
            id: true,
            title: true,
          },
        },
      },
    }),

    db.select({ total: count() }).from(attempts),
  ]);

  const total = totalResult[0]?.total ?? 0;

  return {
    data: data.map((attempt) => ({
      id: attempt.id,
      student: attempt.user,
      exam: attempt.exam,
      status: attempt.status,
      score:
        attempt.score === null
          ? null
          : Number(attempt.score),
      startedAt: attempt.startedAt,
      submittedAt: attempt.submittedAt,
    })),

    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };

  
}

export { getDashboardOverview, getRevenueStatistics, getRecentPurchases, getRecentAttempts }