import { Router } from "express";
import { createUserController, verifyEmailController, loginUserController, updateUserController, getAllUsersController } from "./users.controller.js";
import { authenticate } from "../../middlewares/auth.middleware.js";


const router  = Router();

router.post("/create-user", createUserController)
router.post("/verify-email", verifyEmailController)
router.post("/login", loginUserController)
router.patch("/update-user/:id", authenticate, updateUserController)
router.get("/users", getAllUsersController)

export default router;