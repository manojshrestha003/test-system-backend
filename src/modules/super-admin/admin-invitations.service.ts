import { createHash, randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import { and, asc, eq, gt, lte } from "drizzle-orm";
import { db } from "../../config/db.js";
import { adminInvitations, users } from "../../db/index.js";
import { sendAdminInvitationEmail } from "../../services/email.service.js";
import { AppError } from "../../utils/appError.js";

const fields = {
  id: adminInvitations.id,
  email: adminInvitations.email,
  invitedBy: adminInvitations.invitedBy,
  expiresAt: adminInvitations.expiresAt,
};
const digest = (token: string) => createHash("sha256").update(token).digest("hex");
const existingAccount = "An account already uses this email. Review its role in user management.";

export function listInvitations() {
  return db.select(fields).from(adminInvitations)
    .where(gt(adminInvitations.expiresAt, new Date())).orderBy(asc(adminInvitations.email));
}

export async function inviteAdmin(invitedBy: string, email: string) {
  const token = randomBytes(32).toString("hex");
  const now = new Date();
  const invitation = await db.transaction(async tx => {
    const user = await tx.query.users.findFirst({ where: eq(users.email, email), columns: { id: true } });
    if (user) throw new AppError(existingAccount, 409);
    await tx.delete(adminInvitations).where(and(eq(adminInvitations.email, email), lte(adminInvitations.expiresAt, now)));
    const [created] = await tx.insert(adminInvitations).values({
      email, invitedBy, tokenHash: digest(token), expiresAt: new Date(now.getTime() + 7 * 86400000),
    }).onConflictDoNothing({ target: adminInvitations.email }).returning(fields);
    if (!created) throw new AppError("A pending invitation already exists for this email.", 409);
    return created;
  });
  try {
    await sendAdminInvitationEmail(email, token);
  } catch {
    await db.delete(adminInvitations).where(eq(adminInvitations.id, invitation.id));
    throw new AppError("Invitation email could not be sent. Please retry.", 502);
  }
  return invitation;
}

export async function revokeInvitation(id: string) {
  const [removed] = await db.delete(adminInvitations).where(eq(adminInvitations.id, id)).returning({ id: adminInvitations.id });
  if (!removed) throw new AppError("Invitation not found", 404);
}

export function acceptInvitation(token: string, name: string, password: string) {
  return db.transaction(async tx => {
    const [invite] = await tx.delete(adminInvitations).where(and(
      eq(adminInvitations.tokenHash, digest(token)), gt(adminInvitations.expiresAt, new Date()),
    )).returning({ email: adminInvitations.email, invitedBy: adminInvitations.invitedBy });
    if (!invite) throw new AppError("Invitation is invalid or expired", 400);
    const [sender] = await tx.select({ id: users.id }).from(users).where(and(
      eq(users.id, invite.invitedBy), eq(users.role, "SUPER_ADMIN"), eq(users.status, "ACTIVE"),
    )).for("share");
    if (!sender) throw new AppError("Invitation is no longer valid", 400);
    const [user] = await tx.insert(users).values({
      email: invite.email, name, passwordHash: await bcrypt.hash(password, 12),
      role: "ADMIN", emailVerified: true, emailVerifiedAt: new Date(),
    }).onConflictDoNothing({ target: users.email }).returning({ id: users.id, email: users.email, role: users.role });
    if (!user) throw new AppError(existingAccount, 409);
    return user;
  });
}
