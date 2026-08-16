import type { Request, Response } from "express";
import argon2 from "argon2";
import { createUserSchema, verifyEmailSchema, loginSchema, updateUserSchema, userIdSchema } from "./user.schema.js";
import { createUser, loginUser, updateUser, getAllUsers } from "./user.service.js";
import { verifyEmail } from "../../services/verifyEmail.service.js";
import { signAuthToken } from "../../utils/jwt.js";


export  async function createUserController(req: Request, res: Response){
    const data = createUserSchema.parse(req.body);

    const passwordHash =  await argon2.hash(data.password)

    const { user, otpResent } = await createUser({
       name: data.name,
       email: data.email,
       passwordHash,
       ...(data.role ? { role: data.role } : {}),
    })

    return res.status(otpResent ? 200 : 201).json({
        success:true,
        message: otpResent ? "User already exists. A new OTP has been sent." : "User Created Successfully",
        data: user
    })
}


export async function verifyEmailController(req: Request, res: Response){
    const data = verifyEmailSchema.parse(req.body);

    const user = await verifyEmail(data.email, data.otp);

    const token = await signAuthToken(user)

    return res.status(200).json({
        success: true,
        message: "Email verified successfully",
        data: {user, token}
    });
}


export async function loginUserController(req: Request, res: Response){
    const data = loginSchema.parse(req.body);

    const { user, token } = await loginUser(data);

    return res.status(200).json({
        success: true,
        message: "Login successful",
        data: { user, token }
    });
}

export async function updateUserController(req: Request, res: Response){
    const { id } = userIdSchema.parse(req.params);

    const data = updateUserSchema.parse(req.body);

    const user = await updateUser(id, data);

    return res.status(200).json({
        success: true,
        message: "User updated successfully",
        data: { user }
    });
}

export async function getAllUsersController(_req: Request, res: Response){
    const users = await getAllUsers();

    return res.status(200).json({
        success: true,
        message: "Users fetched successfully",
        data: { users }
    });
}