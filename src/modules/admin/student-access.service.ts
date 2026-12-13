import { and, eq, exists, isNull, sql, type SQL } from "drizzle-orm";
import { alias, type AnyPgColumn } from "drizzle-orm/pg-core";
import { db } from "../../config/db.js";
import { adminStudentAssignments, users } from "../../db/index.js";
import { AppError } from "../../utils/appError.js";

const assignedStudent = alias(users, "assigned_student");

export type AccessActor = {
  id: string;
  role: string;
};

export function getStudentScope(
  actor: AccessActor,
  studentIdColumn: AnyPgColumn,
): SQL {
  if (actor.role === "SUPER_ADMIN") {
    return sql`true`;
  }

  if (actor.role !== "ADMIN") {
    return sql`false`;
  }

  return exists(
    db
      .select({ id: adminStudentAssignments.id })
      .from(adminStudentAssignments)
      .innerJoin(
        assignedStudent,
        eq(assignedStudent.id, adminStudentAssignments.studentId),
      )
      .where(
        and(
          eq(adminStudentAssignments.adminId, actor.id),
          sql`${assignedStudent.id} = ${studentIdColumn}`,
          eq(assignedStudent.role, "STUDENT"),
          isNull(adminStudentAssignments.endedAt),
        ),
      ),
  );
}

export async function assertCanAccessStudent(
  actor: AccessActor,
  studentId: string,
) {
  if (actor.id === studentId || actor.role === "SUPER_ADMIN") {
    return;
  }

  if (actor.role === "ADMIN") {
    const [assignment] = await db
      .select({ id: adminStudentAssignments.id })
      .from(adminStudentAssignments)
      .innerJoin(
        assignedStudent,
        eq(assignedStudent.id, adminStudentAssignments.studentId),
      )
      .where(
        and(
          eq(adminStudentAssignments.adminId, actor.id),
          eq(adminStudentAssignments.studentId, studentId),
          eq(assignedStudent.role, "STUDENT"),
          isNull(adminStudentAssignments.endedAt),
        ),
      )
      .limit(1);

    if (assignment) {
      return;
    }
  }

  throw new AppError("Student not found", 404);
}

export async function assertCanManageStudent(
  actor: AccessActor,
  studentId: string,
) {
  const student = await db.query.users.findFirst({
    where: and(eq(users.id, studentId), eq(users.role, "STUDENT")),
    columns: { id: true },
  });

  if (!student) {
    throw new AppError("Student not found", 404);
  }

  await assertCanAccessStudent(actor, studentId);
  return student;
}
