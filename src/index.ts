import express from "express";
import type { NextFunction, Request, Response } from "express";
import cors from "cors";
import helmet from "helmet";
import { apiLimiter } from "./middlewares/rateLimit.js";
import { ZodError } from "zod";
import userRoutes from "./modules/users/user.routes.js";
import categoryRoutes from "./modules/categories/category.routes.js";
import questionSetRoutes from "./modules/questionsets/questionSet.route.js"
import questionRoutes from "./modules/questions/question.routes.js";
import purchaseRoutes from "./modules/purchases/purchase.route.js";
import paymentRoutes from "./modules/payments/payment.route.js";
import examRoutes from "./modules/exam/exam.routes.js";
import attemptRoutes from "./modules/attempts/attempt.routes.js";
import { env } from "./config/env.js";
import { redis } from "./config/redis.js";
import { AppError } from "./utils/appError.js";
import adminRoutes from "./modules/admin/admin.routes.js";
import superAdminRoutes from "./modules/super-admin/super-admin.routes.js";
import aiRoutes from "./modules/ai/ai.route.js";
import notificationRoutes from "./modules/notification/notification.routes.js";


const app = express();
//redis 
redis.connect();

/* Security  */
app.use(helmet());

/* CORS */
app.use(
  cors({
    origin: env.CORS_ORIGIN,
    credentials: true,
    exposedHeaders: ["RateLimit", "RateLimit-Policy", "Retry-After"],
  }),
);

app.use("/api/v3", apiLimiter);

/* Body parsers */
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use((req, _res, next) => {
  console.log(`${req.method} ${req.originalUrl}`);
  next();
});

/* Routes */
app.use("/api/v3/auth", userRoutes);
app.use("/api/v3/super-admin/admin-invitations", superAdminRoutes);
app.use("/api/v3/categories", categoryRoutes);
app.use("/api/v3/question-sets", questionSetRoutes)
app.use("/api/v3/questions", questionRoutes);
app.use("/api/v3", attemptRoutes);
app.use("/api/v3/purchases", purchaseRoutes);
app.use("/api/v3/payments", paymentRoutes);
app.use("/api/v3/exam", examRoutes)
app.use("/api/v3/dashboard", adminRoutes)
app.use("/api/v3/ai", aiRoutes)
app.use("/api/v3/notifications", notificationRoutes)

/* Error handler */
app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  if (err instanceof ZodError) {
    const issue = err.issues[0];
    return res.status(400).json({
      success: false,
      message: issue?.path.length
        ? `${issue.path.join(".")}: ${issue.message}`
        : issue?.message ?? "Invalid request data",
      errors: err.flatten().fieldErrors,
    });
  }

  if (err instanceof SyntaxError && "type" in err && err.type === "entity.parse.failed") {
    return res.status(400).json({ success: false, message: "Invalid JSON in request body" });
  }

  const isAppError = err instanceof AppError;
  const statusCode = isAppError ? err.statusCode : 500;
  if (statusCode >= 500) console.error(err);
  const message = isAppError ? err.message : "Internal Server Error";
  return res.status(statusCode).json({
    success: false,
    message,
  });
});

app.listen(env.PORT, () => {
  console.log(`Server running on  PORT ${env.PORT}`);
});

export default app;
