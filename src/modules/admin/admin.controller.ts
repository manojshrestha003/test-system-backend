import type { Request, Response } from "express";
import { getDashboardOverview } from "./admin.service.js";

const getDashboardOverviewController = async (
  _req: Request,
  res: Response,
) => {
  const overview = await getDashboardOverview();
  return res.status(200).json({
    success: true,
    message: "Dashboard overview fetched successfully",
    data: overview,
  });
};

export { getDashboardOverviewController };

