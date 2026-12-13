import { categoryIdScope, questionSetIdScope, examScope, examIdScope } from "../admin/content-access.service.js";
import { db } from "../../config/db.js";
import { questionSets , users,
  questions,
  exams,
  purchases,
  attempts, } from "../../db/index.js";
import { and, count, desc, eq, sql, sum } from "drizzle-orm";
import { payments } from "../../db/index.js";
import { AppError } from "../../utils/appError.js";
import { getAttemptResult } from "../attempts/attempt.service.js";
import {
  assertCanManageStudent,
  getStudentScope,
  type AccessActor,
} from "./student-access.service.js";


const getDashboardOverview = async (actor: AccessActor) => {
  assertAdmin(actor);
    const purchaseScope = and(getStudentScope(actor, purchases.userId), questionSetIdScope(actor, purchases.questionSetId));
    const attemptScope = and(getStudentScope(actor, attempts.userId), examIdScope(actor, attempts.examId));
    const userScope = getStudentScope(actor, users.id);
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
    db.select({ count: count() }).from(users).where(
      and(eq(users.role, "STUDENT"), userScope),
    ),

    db.select({ count: count() }).from(questionSets).where(categoryIdScope(actor, questionSets.categoryId)),

    db.select({ count: count() }).from(questions).where(questionSetIdScope(actor, questions.questionSetId)),

    db.select({ count: count() }).from(exams).where(examScope(actor)),

    db.select({ count: count() }).from(purchases).where(purchaseScope),

    db
      .select({ count: count() })
      .from(purchases)
      .where(and(eq(purchases.status, "COMPLETED"), purchaseScope)),

    db.select({ count: count() }).from(attempts).where(attemptScope),

    db
      .select({ count: count() })
      .from(attempts)
      .where(and(eq(attempts.status, "COMPLETED"), attemptScope)),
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

const getRevenueStatistics = async (actor: AccessActor) => {
  assertAdmin(actor);
  const scope = and(getStudentScope(actor, purchases.userId), questionSetIdScope(actor, purchases.questionSetId));
  const totalRevenue = await db
    .select({
      currency: payments.currency,
      amount: sum(payments.amount),
    })
    .from(payments)
    .innerJoin(purchases, eq(payments.purchaseId, purchases.id))
    .where(and(eq(payments.status, "SUCCESS"), scope))
    .groupBy(payments.currency);

  //Total successful payments
  const totalPayments = await db
    .select({
      total: count(),
    })
    .from(payments)
    .innerJoin(purchases, eq(payments.purchaseId, purchases.id))
    .where(and(eq(payments.status, "SUCCESS"), scope));

  //Monthly revenue grouped by currency
  const month = sql<string>`to_char(${payments.paidAt}, 'YYYY-MM')`;

  const monthlyRevenue = await db
    .select({
      month,
      currency: payments.currency,
      revenue: sum(payments.amount),
    })
    .from(payments)
    .innerJoin(purchases, eq(payments.purchaseId, purchases.id))
    .where(and(eq(payments.status, "SUCCESS"), scope))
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
const getRecentPurchases = async (
  actor: AccessActor,
  page = 1,
  limit = 10,
) => {
  assertAdmin(actor);
  const offset = (page - 1) * limit;

  const where = and(getStudentScope(actor, purchases.userId), questionSetIdScope(actor, purchases.questionSetId));
  const [data, totalResult] = await Promise.all([
    db.query.purchases.findMany({
      where,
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
    }),
    db.select({ total: count() }).from(purchases).where(where),
  ]);
  const total = totalResult[0]?.total ?? 0;

  return {
    data,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
};

//get recent attempts 
const getRecentAttempts = async (
  actor: AccessActor,
  page = 1,
  limit = 10,
) => {
  assertAdmin(actor);
    const offset = (page - 1) * limit;
  const where = and(getStudentScope(actor, attempts.userId), examIdScope(actor, attempts.examId));

  const [data, totalResult] = await Promise.all([
    db.query.attempts.findMany({
      where,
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

    db.select({ total: count() }).from(attempts).where(where),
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

function assertAdmin(actor: AccessActor) {
  if (actor.role !== "ADMIN" && actor.role !== "SUPER_ADMIN") {
    throw new AppError("You do not have permission to access admin data", 403);
  }
}

type DashboardSection = "overview" | "revenue" | "recentPurchases" | "recentAttempts";

type DashboardOptions = {
  actor: AccessActor;
  sections: DashboardSection[];
  purchasesPage: number;
  purchasesLimit: number;
  attemptsPage: number;
  attemptsLimit: number;
};

const getStudentPurchases = async (
  actor: AccessActor,
  studentId: string,
) => {
  assertAdmin(actor);
  await assertCanManageStudent(actor, studentId);
  return db.query.purchases.findMany({
    where: and(eq(purchases.userId, studentId), questionSetIdScope(actor, purchases.questionSetId)),
    orderBy: [desc(purchases.createdAt)],
    with: {
      payments: true,
      questionSet: {
        columns: { id: true, title: true },
      },
    },
  });
};

const getStudentAttempts = async (
  actor: AccessActor,
  studentId: string,
  page = 1,
  limit = 10,
) => {
  assertAdmin(actor);
  await assertCanManageStudent(actor, studentId);
  const where = and(eq(attempts.userId, studentId), examIdScope(actor, attempts.examId));
  const offset = (page - 1) * limit;
  const [data, totalResult] = await Promise.all([
    db.query.attempts.findMany({
      where,
      limit,
      offset,
      orderBy: [desc(attempts.createdAt)],
      with: {
        exam: {
          columns: { id: true, title: true },
        },
      },
    }),
    db.select({ total: count() }).from(attempts).where(where),
  ]);
  const total = totalResult[0]?.total ?? 0;

  return {
    data,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  };
};

const getStudentAttemptResult = async (
  actor: AccessActor,
  studentId: string,
  attemptId: string,
) => {
  assertAdmin(actor);
  await assertCanManageStudent(actor, studentId);
  return getAttemptResult(actor, studentId, attemptId);
};

const getAdminDashboard = async ({
  actor,
  sections,
  purchasesPage,
  purchasesLimit,
  attemptsPage,
  attemptsLimit,
}: DashboardOptions) => {
  const tasks: Partial<Record<DashboardSection, Promise<unknown>>> = {};

  if (sections.includes("overview")) {
    tasks.overview = getDashboardOverview(actor);
  }
  if (sections.includes("revenue")) {
    tasks.revenue = getRevenueStatistics(actor);
  }
  if (sections.includes("recentPurchases")) {
    tasks.recentPurchases = getRecentPurchases(
      actor,
      purchasesPage,
      purchasesLimit,
    );
  }
  if (sections.includes("recentAttempts")) {
    tasks.recentAttempts = getRecentAttempts(
      actor,
      attemptsPage,
      attemptsLimit,
    );
  }

  const entries = await Promise.all(
    Object.entries(tasks).map(async ([key, promise]) => [key, await promise] as const),
  );

  return Object.fromEntries(entries) as {
    overview?: Awaited<ReturnType<typeof getDashboardOverview>>;
    revenue?: Awaited<ReturnType<typeof getRevenueStatistics>>;
    recentPurchases?: Awaited<ReturnType<typeof getRecentPurchases>>;
    recentAttempts?: Awaited<ReturnType<typeof getRecentAttempts>>;
  };
};

export {
  getDashboardOverview,
  getRevenueStatistics,
  getRecentPurchases,
  getRecentAttempts,
  getAdminDashboard,
};
export type { DashboardSection, DashboardOptions };
export { getStudentPurchases, getStudentAttempts };
export { getStudentAttemptResult };