import type { NextFunction, Request, Response } from "express";
import { eq } from "drizzle-orm";
import { db } from "../config/db.js";
import { users } from "../db/index.js";
import { verifyAccessToken } from "../utils/jwt.js";


export async function authenticate(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const authorization = req.headers.authorization;

  if (!authorization) {
    return res.status(401).json({
      success: false,
      message: "Authentication required",
    });
  }
 
  const [scheme, token] = authorization.split(" ");

  if (scheme !== "Bearer" || !token) {
    return res.status(401).json({
      success: false,
      message: "Invalid authorization header",
    });
  }

  let payload;
  try {
    payload = await verifyAccessToken(token);
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: "Invalid or expired access token",
    });
  }

  if (typeof payload.sub !== "string") {
    return res.status(401).json({
      success: false,
      message: "Invalid access token",
    });
  }

  const user = await db.query.users.findFirst({
    where: eq(users.id, payload.sub),
    columns: { id: true, role: true, status: true },
  });

  if (!user || user.status !== "ACTIVE") {
    return res.status(401).json({
      success: false,
      message: "Invalid or inactive account",
    });
  }

  req.user = {
    id: user.id,
    role: user.role,
  };

  next();
}

