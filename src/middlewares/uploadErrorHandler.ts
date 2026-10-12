import multer from "multer";
import type { Request, Response, NextFunction } from "express";
import { UnsupportedFileTypeError } from "../config/multer.js";

export const uploadErrorHandler = (
  err: any,
  req: Request,
  res: Response,
  next: NextFunction
) => {
  if (err instanceof multer.MulterError) {
    if (err.code === "LIMIT_FILE_SIZE") {
      return res.status(400).json({
        success: false,
        message: "File size cannot exceed 5 MB",
      });
    }

    if (err.code === "LIMIT_FILE_COUNT") {
      return res.status(400).json({
        success: false,
        message: "Too many files uploaded",
      });
    }
    
    return res.status(400).json({
      success: false,
      message: err.message,
    });
  }

  if (err instanceof UnsupportedFileTypeError) {
    return res.status(400).json({
      success: false,
      message: err.message,
    });
  }

  next(err);
};