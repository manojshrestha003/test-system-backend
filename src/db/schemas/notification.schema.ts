import {
  jsonb,
  pgTable,
  timestamp,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";
import { users } from "./users.schema.js";

export const notifications = pgTable("notifications", {
  id: uuid("id").defaultRandom().primaryKey(),

  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),

  type: varchar("type", { length: 50 }).notNull(),
  title: varchar("title", { length: 150 }).notNull(),
  message: varchar("message", { length: 500 }).notNull(),

  // Extra information the frontend can use, such as an attempt ID.
  data: jsonb("data").$type<Record<string, string>>(),

  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),

  // null means the user has not read it yet.
  readAt: timestamp("read_at", { withTimezone: true }),
});