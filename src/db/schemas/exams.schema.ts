import { pgTable, uuid, varchar, text, integer, boolean, timestamp, decimal } from "drizzle-orm/pg-core";
import { questionSets } from "./questionsets.schema.js";
import { users } from "./users.schema.js";

export const exams = pgTable("exams", {
  id: uuid("id").defaultRandom().primaryKey(),
  createdBy: uuid("created_by").references(() => users.id, { onDelete: "set null" }),

  questionSetId: uuid("question_set_id")
    .notNull()
    .references(() => questionSets.id),

  title: varchar("title", {
    length: 150,
  }).notNull(),

  description: text("description"),

  durationMinutes: integer("duration_minutes").notNull(),

  totalQuestions: integer("total_questions").notNull(),

  totalMarks: decimal("total_marks", {
    precision: 10,
    scale: 2,
  }).notNull(),

  passingMarks: decimal("passing_marks", {
    precision: 10,
    scale: 2,
  }).notNull(),

  randomizeQuestions: boolean("randomize_questions")
    .default(false)
    .notNull(),

  isActive: boolean("is_active")
    .default(true)
    .notNull(),

  createdAt: timestamp("created_at", {
    withTimezone: true,
  }).defaultNow().notNull(),

  updatedAt: timestamp("updated_at", {
    withTimezone: true,
  }).defaultNow().notNull(),
});
