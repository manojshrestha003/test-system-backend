import { Router } from "express";
import { createUserController,
     verifyEmailController, 
     loginUserController,
      updateUserController, 
      getAllUsersController,
       updateUserStatusController, 
       deleteUserController,
       forgotPasswordController,
       resetPasswordController,
       changePasswordController,
       getMeController,
       refreshTokenController,
       logoutController } from "./users.controller.js";
import { authenticate } from "../../middlewares/auth.middleware.js";
import { authorize } from "../../middlewares/authorize.middleware.js";
import { cloudinaryUpload } from "../../config/multer.js";
import { uploadErrorHandler } from "../../middlewares/uploadErrorHandler.js";


const router  = Router();

router.post("/create-user", createUserController)
router.post("/verify-email", verifyEmailController)
router.post("/login", loginUserController)
router.post("/refresh", refreshTokenController)
router.post("/logout", logoutController)
router.post("/forgot-password", forgotPasswordController)
router.post("/reset-password", resetPasswordController)
router.post("/change-password", authenticate, changePasswordController)
router.get("/me", authenticate, getMeController)
router.patch("/update-user/:id", authenticate, cloudinaryUpload.single("avatar"), updateUserController, uploadErrorHandler)
router.get("/users", authenticate, authorize("ADMIN") ,getAllUsersController)
router.patch("/users/:id/status", authenticate, authorize("ADMIN"), updateUserStatusController)
router.delete("/users/:id", authenticate, authorize("ADMIN"), deleteUserController)

export default router;
