import { GoogleGenAI } from "@google/genai";
import { env } from "./env.js";

export const gemini = new GoogleGenAI({
  apiKey: env.GEMINI_API_KEY,
  httpOptions: {
    retryOptions: {
      attempts: 4,
      initialDelay: 1,
      maxDelay: 8,
      expBase: 2,
      jitter: 1,
      httpStatusCodes: [500, 502, 503, 504],
    },
  },
});
