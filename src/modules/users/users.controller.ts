import type { Request, Response } from "express";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { createUserSchema, verifyEmailSchema, loginSchema, updateUserSchema, 
    userIdSchema, updateUserStatusSchema, forgotPasswordSchema, resetPasswordSchema, 
    changePasswordSchema, updateUserRoleSchema } from "./user.schema.js";
import { createUser, loginUser, updateUser, getAllUsers, updateUserStatus, 
    deleteUser, requestPasswordReset, resetPassword, changePassword, getMe, updateUserRole } from "./user.service.js";
import { verifyEmail } from "../../services/verifyEmail.service.js";
import { uploadImage } from "../../services/cloudinary.service.js";
import {
    issueAuthTokens,
    revokeRefreshToken,
    rotateRefreshToken,
} from "./auth-token.service.js";

const refreshTokenSchema = z.object({
    refreshToken: z.string().min(1),
});


export  async function createUserController(req: Request, res: Response){
    const data = createUserSchema.parse(req.body);

    const passwordHash = await bcrypt.hash(data.password, 12);

    const { user, otpResent } = await createUser({
       name: data.name,
       email: data.email,
       passwordHash,
    })

    return res.status(otpResent ? 200 : 201).json({
        success:true,
        message: otpResent ? "User already exists. A new OTP has been sent." : "User Created Successfully",
        data: user
    })
}


export async function verifyEmailController(req: Request, res: Response){
    const data = verifyEmailSchema.parse(req.body);

    const user = await verifyEmail(data.email, data.otp, data.invitationToken);

    const tokens = await issueAuthTokens(user);

    return res.status(200).json({
        success: true,
        message: "Email verified successfully",
        data: { user, token: tokens.accessToken, ...tokens }
    });
}


export async function loginUserController(req: Request, res: Response){
    const data = loginSchema.parse(req.body);

    const { user, accessToken, refreshToken } = await loginUser(data);

    return res.status(200).json({
        success: true,
        message: "Login successful",
        data: { user, token: accessToken, refreshToken }
    });
}

export async function refreshTokenController(req: Request, res: Response) {
    const { refreshToken } = refreshTokenSchema.parse(req.body);
    const tokens = await rotateRefreshToken(refreshToken);

    return res.status(200).json({
        success: true,
        message: "Tokens refreshed successfully",
        data: { token: tokens.accessToken, ...tokens }
    });
}

export async function logoutController(req: Request, res: Response) {
    const { refreshToken } = refreshTokenSchema.parse(req.body);
    await revokeRefreshToken(refreshToken);

    return res.status(200).json({
        success: true,
        message: "Logged out successfully"
    });
}

export async function updateUserController(req: Request, res: Response){
    const { id } = userIdSchema.parse(req.params);

    const data = updateUserSchema.parse(req.body);

    if (
        req.user!.id !== id &&
        req.user!.role !== "ADMIN" &&
        req.user!.role !== "SUPER_ADMIN"
    ) {
        return res.status(403).json({
            success: false,
            message: "You are not allowed to update this user",
        });
    }

    const avatar = req.file
        ? await uploadImage(req.file.buffer, "test-system/users")
        : undefined;

    const user = await updateUser(id, data, avatar, req.user);

    return res.status(200).json({
        success: true,
        message: "User updated successfully",
        data: { user }
    });
}

export async function getMeController(req: Request, res: Response){
    const user = await getMe(req.user!.id);

    return res.status(200).json({
        success: true,
        message: "User fetched successfully",
        data: { user }
    });
}

export async function getAllUsersController(req: Request, res: Response){
    const role = updateUserRoleSchema.shape.role.optional().parse(req.query.role);
    const users = await getAllUsers(req.user!, role);

    return res.status(200).json({
        success: true,
        message: "Users fetched successfully",
        data: { users }
    });
}

export async function updateUserStatusController(req: Request, res: Response){
    const { id } = userIdSchema.parse(req.params);

    const { status } = updateUserStatusSchema.parse(req.body);

    if (req.user?.id === id) {
        return res.status(400).json({
            success: false,
            message: "You cannot change your own account status",
        });
    }

    const user = await updateUserStatus(id, status, req.user!);

    return res.status(200).json({
        success: true,
        message: "User status updated successfully",
        data: { user }
    });
}

export async function deleteUserController(req: Request, res: Response){
    const { id } = userIdSchema.parse(req.params);

    if (req.user?.id === id) {
        return res.status(400).json({
            success: false,
            message: "You cannot delete your own account",
        });
    }

    const user = await deleteUser(id, req.user!);

    return res.status(200).json({
        success: true,
        message: "User deleted successfully",
        data: { user }
    });
}

export async function updateUserRoleController(req: Request, res: Response) {
    const { id } = userIdSchema.parse(req.params);
    const { role } = updateUserRoleSchema.parse(req.body);

    const user = await updateUserRole(id, role, req.user!);

    return res.status(200).json({
        success: true,
        message: "User role updated successfully",
        data: { user },
    });
}

export async function forgotPasswordController(req: Request, res: Response){
    const { email } = forgotPasswordSchema.parse(req.body);

    await requestPasswordReset(email);

    return res.status(200).json({
        success: true,
        message: "If the email exists, a password reset OTP has been sent.",
    });
}

export async function resetPasswordController(req: Request, res: Response){
    const { email, otp, newPassword } = resetPasswordSchema.parse(req.body);

    const user = await resetPassword(email, otp, newPassword);

    return res.status(200).json({
        success: true,
        message: "Password reset successfully",
        data: { user }
    });
}

export async function changePasswordController(req: Request, res: Response){
    const { currentPassword, newPassword } = changePasswordSchema.parse(req.body);

    const user = await changePassword(req.user!.id, currentPassword, newPassword);

    return res.status(200).json({
        success: true,
        message: "Password changed successfully",
        data: { user }
    });
}
