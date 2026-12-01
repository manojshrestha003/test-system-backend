import { Router } from "express";
import { authenticate } from "../../middlewares/auth.middleware.js";
import {
  listNotificationsController,
  markNotificationReadController,
} from "./notification.controller.js";

const router = Router();

router.get("/", authenticate, listNotificationsController);
router.patch(
  "/:notificationId/read",
  authenticate,
  markNotificationReadController,
);
export default router;
