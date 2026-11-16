import type { Request, Response } from "express";
import { getDashboardOverview, getRevenueStatistics } from "./admin.service.js";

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

const revenueStatisticsController = async(req:Request, res: Response) =>{
  try {
    const revenue = await getRevenueStatistics();

    return res.status(200).json({
      success: true,
      message: "Revenue statistics fetched successfully",
      data: revenue,
    });
  } catch (error) {
  }  
}

export { getDashboardOverviewController, revenueStatisticsController };

