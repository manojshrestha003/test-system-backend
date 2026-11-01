import { pgTable, uuid, varchar, text, decimal, integer,boolean, timestamp } from "drizzle-orm/pg-core"
import { categories } from "./categories.schema.js"

export const questionSets =  pgTable("question_sets", {
  id: uuid("id")
    .defaultRandom()
    .primaryKey(),

    categoryId: uuid("category_id")
     .notNull()
     .references(()=> categories.id),

    title: varchar("title", {
      length:150
    }).notNull(),

    description: text("description"),

    price: decimal("price", {
    precision: 10,
    scale: 2,
  }).notNull(),

  currency: varchar("currency", {
    length: 3,
  })
    .default("NPR")
    .notNull(),

  accessDurationDays: integer(
    "access_duration_days",
  ).notNull(),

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
})