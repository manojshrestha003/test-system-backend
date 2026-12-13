import type { NextFunction, Request, Response } from "express";

export function authorize(...roles: string[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    const isSuperAdminForAdminRoute =
      req.user?.role === "SUPER_ADMIN" && roles.includes("ADMIN");
    if (
      !req.user ||
      (!roles.includes(req.user.role) && !isSuperAdminForAdminRoute)
    ) {
      return res.status(403).json({
        success: false,
        message: "You do not have permission to perform this action",
      });
    }
    next();
  };
}
