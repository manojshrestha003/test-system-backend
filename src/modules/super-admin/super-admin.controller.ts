import type { Request, Response } from "express";
import { userIdSchema } from "../users/user.schema.js";
import { acceptInvitation, inviteAdmin, listInvitations, revokeInvitation } from "./admin-invitations.service.js";
import { acceptSchema, emailSchema } from "./superadmin.schema.js";

export async function acceptInvitationController(req: Request, res: Response) {
  const { token, name, password } = acceptSchema.parse(req.body);
  const user = await acceptInvitation(token, name, password);
  res.status(201).json({ success: true, data: { user } });
}

export async function listInvitationController(_req: Request, res: Response) {
  const invitations = await listInvitations();
  res.status(200).json({
    success: true,
    message: "Invitation fetched successfully",
    data: { invitations },
  });
}

export async function inviteAdminController(req: Request, res: Response) {
  const email = emailSchema.parse(req.body?.email);
  const invitation = await inviteAdmin(req.user!.id, email);
  res.status(201).json({
    success: true,
    message: "Invitation sent successfully",
    data: { invitation },
  });
}

export async function revokeInvitationController(req: Request, res: Response) {
  const { id } = userIdSchema.parse(req.params);
  await revokeInvitation(id);
  res.sendStatus(204);
}
