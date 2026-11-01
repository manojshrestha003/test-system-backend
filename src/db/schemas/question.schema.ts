import { pgTable, uuid, text, decimal, boolean , timestamp, integer } from "drizzle-orm/pg-core";
import { questionSets } from "./questionsets.schema.js";
//Scheman for question
export const questions = pgTable("questions", {
  id: uuid("id")
    .defaultRandom()
    .primaryKey(),

  questionSetId: uuid("question_set_id")
    .notNull()
    .references(() => questionSets.id, {
      onDelete: "cascade",
    }),

  questionText: text("question_text")
    .notNull(),

  imageUrl: text("image_url"),

  explanation: text("explanation"),

  marks: decimal("marks", {
    precision: 5,
    scale: 2,
  })
    .default("1.00")
    .notNull(),

  questionOrder: integer("question_order")
    .notNull(),

  isActive: boolean("is_active")
    .default(true)
    .notNull(),

  createdAt: timestamp("created_at", {
    withTimezone: true,
  })
    .defaultNow()
    .notNull(),

  updatedAt: timestamp("updated_at", {
    withTimezone: true,
  })
    .defaultNow()
    .notNull(),
});


//Sechma  for  Options
export const questionOptions = pgTable(
  "question_options",
  {
    id: uuid("id")
      .defaultRandom()
      .primaryKey(),

    questionId: uuid("question_id")
      .notNull()
      .references(() => questions.id, {
        onDelete: "cascade",
      }),

    optionText: text("option_text")
      .notNull(),

    isCorrect: boolean("is_correct")
      .default(false)
      .notNull(),

    optionOrder: integer("option_order")
      .notNull(),

    createdAt: timestamp("created_at", {
      withTimezone: true,
    })
      .defaultNow()
      .notNull(),

    updatedAt: timestamp("updated_at", {
      withTimezone: true,
    })
      .defaultNow()
      .notNull(),
  },
);