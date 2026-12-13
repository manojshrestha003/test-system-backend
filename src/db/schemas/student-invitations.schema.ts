import { pgTable, timestamp, uuid, varchar } from "drizzle-orm/pg-core";
import { users } from "./users.schema.js";

export const studentInvitations = pgTable("student_invitations", {
  tokenHash: varchar("token_hash", { length: 64 }).primaryKey(),
  adminId: uuid("admin_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  email: varchar("email", { length: 255 }).notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
});
