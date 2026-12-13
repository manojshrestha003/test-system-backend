import { createHash, randomBytes } from "node:crypto";
import { and, eq, gt, isNull } from "drizzle-orm";
import { db } from "../../config/db.js";
import { adminStudentAssignments, studentInvitations, users } from "../../db/index.js";
import { AppError } from "../../utils/appError.js";
import { sendStudentInvitationEmail } from "../../services/email.service.js";
import { assertAssignableUsers } from "./assignments.service.js";

const digest = (token: string) => createHash("sha256").update(token).digest("hex");

export async function inviteStudent(adminId: string, email: string) {
  const admin = await db.query.users.findFirst({
    where: and(eq(users.id, adminId), eq(users.role, "ADMIN"), eq(users.status, "ACTIVE"), eq(users.emailVerified, true)),
    columns: { name: true },
  });
  if (!admin) throw new AppError("A verified admin account is required", 403);
  const registered = await db.query.users.findFirst({
    where: and(eq(users.email, email), eq(users.emailVerified, true)), columns: { id: true },
  });
  if (registered) throw new AppError("For an existing account, ask a super admin to assign the student.", 409);

  const token = randomBytes(32).toString("hex");
  const tokenHash = digest(token);
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  await db.insert(studentInvitations).values({ adminId, email, tokenHash, expiresAt });
  try {
    await sendStudentInvitationEmail(email, admin.name, token);
  } catch {
    await db.delete(studentInvitations).where(eq(studentInvitations.tokenHash, tokenHash));
    throw new AppError("Invitation email could not be sent. Please retry.", 502);
  }
}

export async function redeemStudentInvitation(
  tx: Parameters<Parameters<typeof db.transaction>[0]>[0],
  token: string, studentId: string, email: string,
) {
  const [invite] = await tx.delete(studentInvitations).where(and(
    eq(studentInvitations.tokenHash, digest(token)), eq(studentInvitations.email, email),
    gt(studentInvitations.expiresAt, new Date()),
  )).returning();
  if (!invite) throw new AppError("Invitation is invalid or expired", 400);
  await assertAssignableUsers(tx, invite.adminId, studentId);
  const current = await tx.query.adminStudentAssignments.findFirst({
    where: and(eq(adminStudentAssignments.studentId, studentId), isNull(adminStudentAssignments.endedAt)),
  });
  if (current && current.adminId !== invite.adminId) {
    throw new AppError("A super admin must transfer this student", 409);
  }
  if (!current) {
    await tx.insert(adminStudentAssignments).values({ studentId, adminId: invite.adminId, assignedBy: invite.adminId });
  }
}
