import type { Request, Response } from "express";
import { getDashboardOverview, getRevenueStatistics, getRecentPurchases ,getRecentAttempts} from "./admin.service.js";


//Dashboard overview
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

//revenue statistics 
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

//refcent purchase  controller 
const recentPurchasesController = async (   req: Request,
  res: Response,
) =>{
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(
      100,
      Math.max(1, Number(req.query.limit) || 10),
    );

    const result = await getRecentPurchases(page, limit);

    return res.status(200).json({
      success: true,
      message: "Recent purchases fetched successfully",
      data: result,
    });
  } catch (error) {
  }
}

//get recent attempts controller 
const recentAttemptsController  = async(req: Request, res:Response) =>{
  try {
    const page = Math.max(
      1,
      Number(req.query.page) || 1,
    );

    const limit = Math.min(
      100,
      Math.max(1, Number(req.query.limit) || 10),
    );

    const result = await getRecentAttempts(page, limit);

    return res.status(200).json({
      success: true,
      message: "Recent attempts fetched successfully",
      data: result,
    });
  } catch (error) {
  }

  
}

export { getDashboardOverviewController, 
  revenueStatisticsController, recentPurchasesController,
   recentAttemptsController };

