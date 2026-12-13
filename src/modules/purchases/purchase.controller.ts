import  type { Request, Response } from "express";
import { createPurchaseSchema } from "./purchase.schema.js";
import { createPurchase, getAllPurchases, getPurchasesByUser } from "./purchases.service.js";

const createPurchaseController = async(req:Request, res: Response)=>{
    const data = createPurchaseSchema.parse(req.body)
    const  userId = req.user?.id;

    if (!userId) {
        return res.status(401).json({
            success: false,
            message: "Authentication required",
        });
    }

    const { purchase, created } = await createPurchase(req.user!, data)
    return res.status(created ? 201 : 200).json({
        success: true,
        message: created ? "Purchase created successfully" : "Purchase already exists",
        data:  purchase
    })
}

const getAllPurchasesController = async (req: Request, res: Response) => {
    const purchases = await getAllPurchases(req.user!);

    return res.status(200).json({
        success: true,
        message: "Purchases fetched successfully",
        data: { purchases },
    });
};

const getMyPurchasesController = async (req: Request, res: Response) => {
    const userId = req.user?.id;

    if (!userId) {
        return res.status(401).json({
            success: false,
            message: "Authentication required",
        });
    }

    const purchases = await getPurchasesByUser(req.user!);

    return res.status(200).json({
        success: true,
        message: "Purchases fetched successfully",
        data: { purchases },
    });
};

export { createPurchaseController, getAllPurchasesController, getMyPurchasesController }
