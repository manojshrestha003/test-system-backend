import "dotenv/config";
import { jwtVerify, SignJWT } from "jose";

import { env } from "../config/env.js";

const secret = new TextEncoder().encode(env.JWT_SECRET.trim());

export async function signAuthToken(user: { id: string; email: string; role:
     string; name: string,  }) {
  return new SignJWT({
    sub: user.id,
    email: user.email,
    role: user.role,
    name: user.name,
    status: "ACTIVE",
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("1d")
    .sign(secret);
}

export async function veryfyToken(token: string){
    const {payload} = await jwtVerify(token, secret)
    return payload
}