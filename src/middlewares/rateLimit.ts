import { rateLimit } from "express-rate-limit";

const minute = 60_000;

function createLimiter(
  identifier: string,
  limit: number,
  windowMs: number,
  message: string,
  skipSuccessfulRequests = false,
) {
  return rateLimit({
    identifier,
    limit,
    windowMs,
    skipSuccessfulRequests,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: { success: false, message },
  });
}

export const apiLimiter = createLimiter(
  "api", 300, minute, "Too many requests. Please try again later.",
);

export const loginLimiter = createLimiter(
  "login", 10, 15 * minute, "Too many failed login attempts. Please try again later.", true,
);


export const registrationLimiter = createLimiter(
  "registration", 5, 15 * minute, "Too many registration requests. Please try again later.",
);

export const forgotPasswordLimiter = createLimiter(
  "forgot-password", 5, 15 * minute, "Too many password reset requests. Please try again later.",
);

export const verifyEmailLimiter = createLimiter(
  "verify-email", 5, 15 * minute, "Too many email verification attempts. Please try again later.",
);
export const resetPasswordLimiter = createLimiter(
  "reset-password", 5, 15 * minute, "Too many password reset attempts. Please try again later.",
);

export const changePasswordLimiter = createLimiter(
  "change-password", 5, 15 * minute, "Too many password change attempts. Please try again later.",
);

export const invitationLimiter = createLimiter(
  "invite", 20, 15 * minute, "Too many invitation requests. Please try again later.",
);

export const acceptInvitationLimiter = createLimiter(
  "accept-invitation", 10, 15 * minute, "Too many invitation attempts. Please try again later.",
);

export const aiLimiter = createLimiter(
  "ai", 10, minute, "Too many question generation requests. Please try again later.",
);
