import { relations } from "drizzle-orm";
import { questionSets } from "./questionsets.schema.js";
import { categories } from "./categories.schema.js";
import { questions, questionOptions } from "./question.schema.js";
import { purchases, payments } from "./purchase.schema.js";
import { users } from "./users.schema.js";
import { attempts, attemptAnswers, attemptQuestions } from "./attempts.schema.js";
import { exams } from "./exams.schema.js";

export const questionSetsRelations = relations(
  questionSets,
  ({ one, many }) => ({
    category: one(categories, {
      fields: [questionSets.categoryId],
      references: [categories.id],
    }),
    questions: many(questions),
  }),
);

export const questionsRelations = relations(
  questions,
  ({ one, many }) => ({
    questionSet: one(questionSets, {
      fields: [questions.questionSetId],
      references: [questionSets.id],
    }),
    options: many(questionOptions),
  }),
);

export const questionOptionsRelations = relations(
  questionOptions,
  ({ one }) => ({
    question: one(questions, {
      fields: [questionOptions.questionId],
      references: [questions.id],
    }),
  }),
);

export const purchasesRelations = relations(
  purchases,
  ({ one, many }) => ({
    user: one(users, {
      fields: [purchases.userId],
      references: [users.id],
    }),
    questionSet: one(questionSets, {
      fields: [purchases.questionSetId],
      references: [questionSets.id],
    }),
    payments: many(payments),
  }),
);

export const paymentsRelations = relations(
  payments,
  ({ one }) => ({
    purchase: one(purchases, {
      fields: [payments.purchaseId],
      references: [purchases.id],
    }),
  }),
);


export const attemptsRelations = relations(
  attempts,
  ({ one, many }) => ({
    user: one(users, {
      fields: [attempts.userId],
      references: [users.id],
    }),
    exam: one(exams, {
      fields: [attempts.examId],
      references: [exams.id],
    }),
    answers: many(attemptAnswers),
    questions: many(attemptQuestions),
  }),
);

//exam relaions 
export const examsRelations = relations(
  exams,
  ({ one, many }) => ({
    questionSet: one(questionSets, {
      fields: [exams.questionSetId],
      references: [questionSets.id],
    }),
    attempts: many(attempts),
  }),
);