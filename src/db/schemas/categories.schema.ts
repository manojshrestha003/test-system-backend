import { users } from "./users.schema.js";
import { pgTable, uuid, varchar, text, boolean, timestamp, unique } from "drizzle-orm/pg-core";

export const categories = pgTable("categories", {
  id: uuid("id")
    .defaultRandom()
    .primaryKey(),

  ownerId: uuid("owner_id").references(() => users.id, { onDelete: "set null" }),

  name: varchar("name", {
    length: 100,
  }).notNull(),

  description: text("description"),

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
}, table => [unique("categories_owner_name_unique").on(table.ownerId, table.name)]);
