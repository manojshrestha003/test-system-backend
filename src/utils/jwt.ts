import "dotenv/config";
import { jwtVerify, SignJWT } from "jose";

import { env } from "../config/env.js";

const secret = new TextEncoder().encode(env.JWT_SECRET.trim());

export async function signAccessToken(user: {
  id: string;
  email: string;
  role: string;
  name: string;
}) {
  return new SignJWT({
    email: user.email,
    role: user.role,
    name: user.name,
    tokenUse: "access",
  })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(user.id)
    .setIssuedAt()
    .setExpirationTime("15m")
    .sign(secret);
}

export async function verifyAccessToken(token: string) {
  const { payload } = await jwtVerify(token, secret);

  if (payload.tokenUse !== "access") {
    throw new Error("Invalid token type");
  }

  return payload;
}