import { sql } from "drizzle-orm";
import {
  index,
  pgTable,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { users } from "./users.schema.js";

export const adminStudentAssignments = pgTable(
  "admin_student_assignments",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    adminId: uuid("admin_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    studentId: uuid("student_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    assignedBy: uuid("assigned_by")
      .notNull()
      .references(() => users.id),
    assignedAt: timestamp("assigned_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    endedAt: timestamp("ended_at", { withTimezone: true }),
  },
  (table) => [
    uniqueIndex("admin_student_assignments_active_student_idx")
      .on(table.studentId)
      .where(sql`${table.endedAt} IS NULL`),
    index("admin_student_assignments_active_admin_idx")
      .on(table.adminId, table.studentId)
      .where(sql`${table.endedAt} IS NULL`),
  ],
);

