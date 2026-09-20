import type { Request, Response } from "express";
import { uploadImage } from "./cloudinary.service.js";

export async function uploadQuestionImageController(
  req: Request,
  res: Response,
) {
  if (!req.file) {
    return res.status(400).json({
      success: false,
      message: "Image is required",
    });
  }

  const result = await uploadImage(req.file.buffer);

  return res.status(201).json({
    success: true,
    message: "Image uploaded successfully",
    data: result,
  });
}
