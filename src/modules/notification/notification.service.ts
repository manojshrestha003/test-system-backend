import { and, count, desc, eq } from "drizzle-orm";
import { db } from "../../config/db.js";
import { notifications } from "../../db/index.js";
import { AppError } from "../../utils/appError.js";

export async function createNotification(input: {
  userId: string;
  type: string;
  title: string;
  message: string;
  data?: Record<string, string>;
}) {
  const [notification] = await db
    .insert(notifications)
    .values(input)
    .returning();
  return notification;
}

export async function listNotifications(
  userId: string,
  page: number,
  limit: number,
) {
  const [rows, countResult] = await Promise.all([
    db.query.notifications.findMany({
      where: eq(notifications.userId, userId),
      orderBy: [desc(notifications.createdAt)],
      limit,
      offset: (page - 1) * limit,
    }),
    db
      .select({ total: count() })
      .from(notifications)
      .where(eq(notifications.userId, userId)),
  ]);

  const total = Number(countResult[0]?.total ?? 0);

  return {
    notifications: rows,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
}

export async function markNotificationRead(
  userId: string,
  notificationId: string,
) {
  const [notification] = await db
    .update(notifications)
    .set({ readAt: new Date() })
    .where(
      and(
        eq(notifications.id, notificationId),
        eq(notifications.userId, userId),
      ),
    )
    .returning();

  if (!notification) {
    throw new AppError("Notification not found", 404);
  }

  return notification;
}