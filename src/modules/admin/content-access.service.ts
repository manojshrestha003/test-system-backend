import { and, eq, gt, inArray, isNull, or } from "drizzle-orm";
import type { AnyPgColumn } from "drizzle-orm/pg-core";
import { db } from "../../config/db.js";
import { categories, questionSets, exams, adminStudentAssignments, purchases } from "../../db/index.js";
import type { AccessActor } from "./student-access.service.js";

export function categoryOwnerScope(actor: AccessActor) {
  if (actor.role === "STUDENT") {
    return inArray(categories.ownerId, db.select({ id: adminStudentAssignments.adminId })
      .from(adminStudentAssignments).where(and(
        eq(adminStudentAssignments.studentId, actor.id), isNull(adminStudentAssignments.endedAt),
      )));
  }
  return actor.role === "ADMIN" ? eq(categories.ownerId, actor.id) : undefined;
}

export function categoryIdScope(actor: AccessActor, column: AnyPgColumn) {
  if (actor.role === "SUPER_ADMIN") return undefined;
  return inArray(column, db.select({ id: categories.id }).from(categories)
    .where(categoryOwnerScope(actor)));
}

export function questionSetIdScope(actor: AccessActor, column: AnyPgColumn) {
  if (actor.role === "SUPER_ADMIN") return undefined;
  return inArray(column, db.select({ id: questionSets.id }).from(questionSets)
    .where(categoryIdScope(actor, questionSets.categoryId)));
}

// Direct study access survives a transfer for the duration already purchased.
export function readableSetScope(actor: AccessActor, column: AnyPgColumn) {
  const catalog = questionSetIdScope(actor, column);
  if (actor.role !== "STUDENT") return catalog;
  return or(catalog, inArray(column, db.select({ id: purchases.questionSetId }).from(purchases)
    .where(and(eq(purchases.userId, actor.id), eq(purchases.status, "COMPLETED"),
      gt(purchases.expiresAt, new Date())))));
}

export function examScope(actor: AccessActor) {
  if (actor.role !== "ADMIN") return undefined;
  return and(eq(exams.createdBy, actor.id), questionSetIdScope(actor, exams.questionSetId));
}

export function examIdScope(actor: AccessActor, column: AnyPgColumn) {
  if (actor.role !== "ADMIN") return undefined;
  return inArray(column, db.select({ id: exams.id }).from(exams).where(examScope(actor)));
}
