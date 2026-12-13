import { and, eq, isNull, or } from "drizzle-orm";
import { db } from "../../config/db.js";
import { adminStudentAssignments, users } from "../../db/index.js";
import { AppError } from "../../utils/appError.js";

function isUniqueViolation(error: unknown) {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === "23505"
  );
}

export async function assertAssignableUsers(
  tx: Parameters<Parameters<typeof db.transaction>[0]>[0],
  adminId: string,
  studentId: string,
) {
  const lockedUsers = await tx
    .select({
      id: users.id,
      role: users.role,
      status: users.status,
      emailVerified: users.emailVerified,
    })
    .from(users)
    .where(or(eq(users.id, adminId), eq(users.id, studentId)))
    .orderBy(users.id)
    .for("update");

  const admin = lockedUsers.find((user) => user.id === adminId);
  const student = lockedUsers.find((user) => user.id === studentId);

  if (
    !admin ||
    admin.role !== "ADMIN" ||
    admin.status !== "ACTIVE" ||
    !admin.emailVerified
  ) {
    throw new AppError("Admin not found", 404);
  }
  if (!student || student.role !== "STUDENT") {
    throw new AppError("Student not found", 404);
  }
}

export async function assignStudentToAdmin(
  adminId: string,
  studentId: string,
  assignedBy: string,
) {
  try {
    return await db.transaction(async (tx) => {
      await assertAssignableUsers(tx, adminId, studentId);
      const current = await tx.query.adminStudentAssignments.findFirst({
        where: and(
          eq(adminStudentAssignments.studentId, studentId),
          isNull(adminStudentAssignments.endedAt),
        ),
      });

      if (current?.adminId === adminId) {
        return current;
      }

      if (current) {
        await tx
          .update(adminStudentAssignments)
          .set({ endedAt: new Date() })
          .where(eq(adminStudentAssignments.id, current.id));
      }

      const [assignment] = await tx
        .insert(adminStudentAssignments)
        .values({ adminId, studentId, assignedBy })
        .returning();

      return assignment;
    });
  } catch (error) {
    if (isUniqueViolation(error)) {
      throw new AppError(
        "Student assignment changed concurrently; retry the request",
        409,
      );
    }
    throw error;
  }
}

export async function unassignStudent(studentId: string) {
  const [assignment] = await db
    .update(adminStudentAssignments)
    .set({ endedAt: new Date() })
    .where(
      and(
        eq(adminStudentAssignments.studentId, studentId),
        isNull(adminStudentAssignments.endedAt),
      ),
    )
    .returning();

  if (!assignment) {
    throw new AppError("Active student assignment not found", 404);
  }

  return assignment;
}

export async function getStudentAssignment(studentId: string) {
  return db.query.adminStudentAssignments.findFirst({
    where: and(
      eq(adminStudentAssignments.studentId, studentId),
      isNull(adminStudentAssignments.endedAt),
    ),
  });
}
