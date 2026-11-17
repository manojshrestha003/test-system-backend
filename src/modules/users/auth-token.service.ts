import { createHash, randomBytes } from "node:crypto";
import { eq } from "drizzle-orm";

import { db } from "../../config/db.js";
import { redis } from "../../config/redis.js";
import { users } from "../../db/index.js";
import { AppError } from "../../utils/appError.js";
import { signAccessToken } from "../../utils/jwt.js";

const REFRESH_TTL_SECONDS = 30 * 24 * 60 * 60;

function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

function refreshKey(tokenHash: string) {
  return `auth:refresh:${tokenHash}`;
}

function userRefreshKey(userId: string) {
  return `auth:user-refresh:${userId}`;
}

export async function issueAuthTokens(user: {
  id: string;
  email: string;
  role: string;
  name: string;
}) {
  const accessToken = await signAccessToken(user);
  const refreshToken = randomBytes(32).toString("base64url");
  const tokenHash = hashToken(refreshToken);

  await redis
    .multi()
    .set(refreshKey(tokenHash), user.id, { EX: REFRESH_TTL_SECONDS })
    .sAdd(userRefreshKey(user.id), tokenHash)
    .expire(userRefreshKey(user.id), REFRESH_TTL_SECONDS)
    .exec();

  return { accessToken, refreshToken };
}

export async function rotateRefreshToken(refreshToken: string) {
  const tokenHash = hashToken(refreshToken);
  const userId = await redis.getDel(refreshKey(tokenHash));

  if (!userId) {
    throw new AppError("Invalid or expired refresh token", 401);
  }

  await redis.sRem(userRefreshKey(userId), tokenHash);

  const user = await db.query.users.findFirst({
    where: eq(users.id, userId),
  });

  if (!user || !user.emailVerified || user.status !== "ACTIVE") {
    throw new AppError("Invalid or expired refresh token", 401);
  }

  return issueAuthTokens(user);
}

export async function revokeRefreshToken(refreshToken: string) {
  const tokenHash = hashToken(refreshToken);
  const userId = await redis.getDel(refreshKey(tokenHash));

  if (userId) {
    await redis.sRem(userRefreshKey(userId), tokenHash);
  }
}

export async function revokeUserRefreshTokens(userId: string) {
  const key = userRefreshKey(userId);
  const tokenHashes = await redis.sMembers(key);

  if (tokenHashes.length > 0) {
    await redis.del(tokenHashes.map(refreshKey));
  }

  await redis.del(key);
}
