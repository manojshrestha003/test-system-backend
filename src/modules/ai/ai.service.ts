import { ApiError, Type } from "@google/genai";

import { gemini } from "../../config/gemini.js";
import { env } from "../../config/env.js";
import { AppError } from "../../utils/appError.js";
import {
  generatedQuestionsResponseSchema,
  type GenerateQuestionsInput,
} from "./ai.schema.js";

export async function generateQuestions({
  topic,
  difficulty,
  numberOfQuestions,
}: GenerateQuestionsInput) {
  let response;

  try {
    response = await gemini.models.generateContent({
      model: env.GEMINI_MODEL,
        contents: `
        Generate original multiple-choice exam questions.
          Return valid JSON with a "questions" array.
        Each question must have questionText, explanation, and exactly four options.
        Each option must have optionText and isCorrect.
        Exactly one option per question must have isCorrect set to true.
        Match the requested topic and difficulty, and return exactly the requested number.

        Topic: ${topic}
        Difficulty: ${difficulty}
        Number of questions: ${numberOfQuestions}
      `,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              questions: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    questionText: { type: Type.STRING },
                    explanation: { type: Type.STRING },
                    options: {
                      type: Type.ARRAY,
                      items: {
                        type: Type.OBJECT,
                        properties: {
                          optionText: { type: Type.STRING },
                          isCorrect: { type: Type.BOOLEAN },
                        },
                        required: ["optionText", "isCorrect"],
                      },
                    },
                  },
                  required: ["questionText", "explanation", "options"],
                },
              },
            },
            required: ["questions"],
          },
      },
    });
  } catch (error) {
    if (error instanceof ApiError) {
      console.error("Gemini API request failed", {
        status: error.status,
        message: error.message,
      });

      if (error.status === 503) {
        throw new AppError(
          "AI service is temporarily busy. Please try again in a few seconds.",
          503,
        );
      }

      if (error.status === 401) {
        throw new AppError(
          "Gemini rejected the API key. Verify GEMINI_API_KEY.",
          502,
        );
      }

      if (error.status === 404) {
        throw new AppError(
          "Gemini model was not found. Verify GEMINI_MODEL.",
          502,
        );
      }

      if (error.status === 429 || error.status === 403) {
        throw new AppError(
          "Gemini quota or access limit reached. Check the API key and Google AI billing.",
          503,
        );
      }

      throw new AppError(
        `Gemini request failed (HTTP ${error.status}). Check server logs for provider details.`,
        502,
      );
    }

    throw error;
  }

  if (!response.text) {
    throw new AppError("Gemini returned an empty response", 502);
  }

  let output: unknown;

  try {
    output = JSON.parse(response.text);
  } catch {
    throw new AppError("AI returned invalid JSON", 502);
  }

  const parsed = generatedQuestionsResponseSchema.safeParse(output);
  if (!parsed.success) {
    throw new AppError("AI returned questions in an invalid format", 502);
  }

  if (parsed.data.questions.length !== numberOfQuestions) {
    throw new AppError("AI returned an unexpected number of questions", 502);
  }

  return parsed.data.questions;
}
