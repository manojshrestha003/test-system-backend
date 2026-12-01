import type { Request, Response } from "express";
import { z } from "zod";
import {
  listNotifications,
  markNotificationRead,
} from "./notification.service.js";

const listQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

const notificationParamsSchema = z.object({
  notificationId: z.string().uuid("Invalid notification ID"),
});

export async function listNotificationsController(
  req: Request,
  res: Response,
) {
  const userId = req.user?.id;

  if (!userId) {
    return res.status(401).json({
      success: false,
      message: "Authentication required",
    });
  }

  const { page, limit } = listQuerySchema.parse(req.query);
  const result = await listNotifications(userId, page, limit);

  return res.status(200).json({
    success: true,
    message: "Notifications fetched successfully",
    data: result.notifications,
    pagination: result.pagination,
  });
}

export async function markNotificationReadController(
  req: Request,
  res: Response,
) {
  const { notificationId } = notificationParamsSchema.parse(req.params);
  const userId = req.user?.id;

  if (!userId) {
    return res.status(401).json({
      success: false,
      message: "Authentication required",
    });
  }

  const notification = await markNotificationRead(userId, notificationId);

  return res.status(200).json({
    success: true,
    message: "Notification marked as read",
    data: notification,
  });
}
