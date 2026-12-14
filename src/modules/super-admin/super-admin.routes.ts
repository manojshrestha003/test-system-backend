import { Router } from "express";
import { authenticate } from "../../middlewares/auth.middleware.js";
import { authorize } from "../../middlewares/authorize.middleware.js";
import {
  acceptInvitationController,
  inviteAdminController,
  listInvitationController,
  revokeInvitationController,
} from "./super-admin.controller.js";

const router = Router();

router.post("/accept", acceptInvitationController);

router.use(authenticate, authorize("SUPER_ADMIN"));
router.get("/", listInvitationController);
router.post("/", inviteAdminController);
router.delete("/:id", revokeInvitationController);

export default router;
