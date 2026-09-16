import type { Request, Response } from "express";

import { createPaymentSchema } from "./payment.schema.js";
import { createPayment } from "./payment.service.js";

const createPaymentController = async (req: Request, res: Response) => {
    const data = createPaymentSchema.parse(req.body);

    const userId = req.user?.id;

    if (!userId) {
        return res.status(401).json({
            success: false,
            message: "Authentication required",
        });
    }

    const payment = await createPayment(userId, data);

    return res.status(201).json({
        success: true,
        message: "Payment created successfully",
        data: payment,
    });
};

export {createPaymentController}