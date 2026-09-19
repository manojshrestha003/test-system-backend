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
       changePasswordController } from "./users.controller.js";
import { authenticate } from "../../middlewares/auth.middleware.js";
import { authorize } from "../../middlewares/authorize.middleware.js";


const router  = Router();

router.post("/create-user", createUserController)
router.post("/verify-email", verifyEmailController)
router.post("/login", loginUserController)
router.post("/forgot-password", forgotPasswordController)
router.post("/reset-password", resetPasswordController)
router.post("/change-password", authenticate, changePasswordController)
router.patch("/update-user/:id", authenticate, updateUserController)
router.get("/users", authenticate, authorize("ADMIN") ,getAllUsersController)
router.patch("/users/:id/status", authenticate, authorize("ADMIN"), updateUserStatusController)
router.delete("/users/:id", authenticate, authorize("ADMIN"), deleteUserController)

export default router;
