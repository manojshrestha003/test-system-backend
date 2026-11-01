import { pgTable, uuid, varchar, text, boolean, timestamp } from "drizzle-orm/pg-core";
import { userRoleEnum, userStatusEnum } from "./enums.js";

export const users = pgTable("users", {
  id: uuid("id").defaultRandom().primaryKey(),

  name: varchar("name", {
    length: 100,
  }).notNull(),

  email: varchar("email", {
    length: 255,
  }).notNull().unique(),

  phone: varchar("phone", {
    length: 15,
  }).unique(),

  passwordHash: varchar("password_hash", {
    length: 255,
  }).notNull(),

  avatar: text("avatar"),

  avatarPublicId: text("avatar_public_id"),

  role: userRoleEnum("role")
    .default("STUDENT")
    .notNull(),

  status: userStatusEnum("status")
    .default("ACTIVE")
    .notNull(),

  emailVerified: boolean("email_verified")
    .default(false)
    .notNull(),

  emailVerifiedAt: timestamp("email_verified_at", {
    withTimezone: true,
  }),

  createdAt: timestamp("created_at", {
    withTimezone: true,
  }).defaultNow().notNull(),

  updatedAt: timestamp("updated_at", {
    withTimezone: true,
  }).defaultNow().notNull(),
});
