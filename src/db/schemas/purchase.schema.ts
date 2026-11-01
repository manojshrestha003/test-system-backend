import { pgTable, uuid, decimal, varchar, timestamp, uniqueIndex } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { purchaseSchemaEnum, paymentMethodEnum, paymentStatusEnum } from "./enums.js";
import { users } from "./users.schema.js";
import { questionSets } from "./questionsets.schema.js";

export const purchases = pgTable("purchases", {
  id: uuid("id")
    .defaultRandom()
    .primaryKey(),

  userId: uuid("user_id")
    .notNull()
    .references(() => users.id),

  questionSetId: uuid("question_set_id")
    .notNull()
    .references(() => questionSets.id),

  amount: decimal("amount", {
    precision: 10,
    scale: 2,
  }).notNull(),

  currency: varchar("currency", {
    length: 3,
  })
    .default("NPR")
    .notNull(),

  status: purchaseSchemaEnum("status")
    .default("PENDING")
    .notNull(),

  purchasedAt: timestamp("purchased_at", {
    withTimezone: true,
  }),

  expiresAt: timestamp("expires_at", {
    withTimezone: true,
  }),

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
}, (table) => [
  uniqueIndex("purchases_user_question_set_pending_idx")
    .on(table.userId, table.questionSetId)
    .where(sql`${table.status} = 'PENDING'`),
]);

export const payments = pgTable("payments", {
  id: uuid("id").defaultRandom().primaryKey(),

  purchaseId: uuid("purchase_id")
    .notNull()
    .references(() => purchases.id),

  transactionId: varchar("transaction_id", {
    length: 255,
  }),

  amount: decimal("amount", {
    precision: 10,
    scale: 2,
  }).notNull(),

  currency: varchar("currency", {
    length: 3,
  }).default("NPR").notNull(),

  paymentMethod: paymentMethodEnum("payment_method").notNull(),

  status: paymentStatusEnum("status")
    .default("PENDING")
    .notNull(),

  failureReason: varchar("failure_reason", {
    length: 255,
  }),

  paidAt: timestamp("paid_at", {
    withTimezone: true,
  }),

  updatedAt: timestamp("updated_at", {
    withTimezone: true,
  }).defaultNow().notNull(),
});