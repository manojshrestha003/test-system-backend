import { createClient } from "redis";
import { env } from "./env.js";

export const redis = createClient({
  url: env.REDIS_URL,
  ...(env.REDIS_TOKEN ? { password: env.REDIS_TOKEN } : {}),
});

redis.on("error", (error) => {
  console.error("Redis Client Error:", error);
});