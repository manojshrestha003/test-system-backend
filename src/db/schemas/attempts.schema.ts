import { pgTable, uuid, timestamp, decimal, integer, unique } from "drizzle-orm/pg-core";
import { users } from "./users.schema.js";
import { exams } from "./exams.schema.js";
import { questions } from "./question.schema.js";
import { questionOptions } from "./question.schema.js";
import { attemptStatusEnum } from "./enums.js";

export const attempts = pgTable("attempts", {
  id: uuid("id").defaultRandom().primaryKey(),

  userId: uuid("user_id")
    .notNull()
    .references(() => users.id),

  examId: uuid("exam_id")
    .notNull()
    .references(() => exams.id),

  startedAt: timestamp("started_at", {
    withTimezone: true,
  }).defaultNow().notNull(),

  endsAt: timestamp("ends_at", {
    withTimezone: true,
  }).notNull(),

  submittedAt: timestamp("submitted_at", {
    withTimezone: true,
  }),

  status: attemptStatusEnum("status")
    .default("IN_PROGRESS")
    .notNull(),

  score: decimal("score", {
    precision: 10,
    scale: 2,
  }),

  createdAt: timestamp("created_at", {
    withTimezone: true,
  }).defaultNow().notNull(),

  updatedAt: timestamp("updated_at", {
    withTimezone: true,
  }).defaultNow().notNull(),
});

export const attemptAnswers = pgTable(
  "attempt_answers",
  {
    id: uuid("id").defaultRandom().primaryKey(),

    attemptId: uuid("attempt_id")
      .notNull()
      .references(() => attempts.id, {
        onDelete: "cascade",
      }),

    questionId: uuid("question_id")
      .notNull()
      .references(() => questions.id),

    selectedOptionId: uuid("selected_option_id")
      .references(() => questionOptions.id),

    answeredAt: timestamp("answered_at", {
      withTimezone: true,
    }).defaultNow().notNull(),

    createdAt: timestamp("created_at", {
      withTimezone: true,
    }).defaultNow().notNull(),

    updatedAt: timestamp("updated_at", {
      withTimezone: true,
    }).defaultNow().notNull(),
  },
  (table) => ({
    attemptQuestionUnique: unique().on(table.attemptId, table.questionId),
  }),
);

export const attemptQuestions = pgTable(
  "attempt_questions",
  {
    id: uuid("id").defaultRandom().primaryKey(),

    attemptId: uuid("attempt_id")
      .notNull()
      .references(() => attempts.id, { onDelete: "cascade" }),

    questionId: uuid("question_id")
      .notNull()
      .references(() => questions.id),

    questionOrder: integer("question_order").notNull(),

    marks: decimal("marks", {
      precision: 5,
      scale: 2,
    }).default("1.00").notNull(),

    createdAt: timestamp("created_at", {
      withTimezone: true,
    }).defaultNow().notNull(),
  },
  (table) => ({
    attemptQuestionUnique: unique().on(table.attemptId, table.questionId),
  }),
);
