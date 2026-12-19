import { Router } from "express";
import { acceptInvitationLimiter, invitationLimiter } from "../../middlewares/rateLimit.js";
import { authenticate } from "../../middlewares/auth.middleware.js";
import { authorize } from "../../middlewares/authorize.middleware.js";
import {
  acceptInvitationController,
  inviteAdminController,
  listInvitationController,
  revokeInvitationController,
} from "./super-admin.controller.js";

const router = Router();

router.post("/accept", acceptInvitationLimiter, acceptInvitationController);
router.get("/", authenticate, authorize("SUPER_ADMIN"), listInvitationController);
router.post("/", authenticate, authorize("SUPER_ADMIN"), invitationLimiter, inviteAdminController);
router.delete("/:id", authenticate, authorize("SUPER_ADMIN"), revokeInvitationController);

export default router;
