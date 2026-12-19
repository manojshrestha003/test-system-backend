import { redeemStudentInvitation } from "../modules/admin/invitations.service.js";
import { AppError } from "../utils/appError.js";
import { and, eq } from "drizzle-orm";

import { db } from "../config/db.js";

import { users } from "../db/index.js";

import { getVerificationOtp, deleteVerificationOtp } from "../modules/users/otp.service.js";

export async function verifyEmail(email: string, otp: string, invitationToken?: string){
    const user  = await db.query.users.findFirst({
        where: eq(users.email, email)
    })

    if(!user){
        throw new AppError("User not found", 404);
    }

    if(user.emailVerified){
        throw new AppError("Email already verified", 409);
    }
    
    const storedOtp = await getVerificationOtp(email);

    if(!storedOtp){
        throw new AppError("OTP expired or does not exist");
    }

    if(storedOtp !==otp){
        throw new AppError("Invalid OTP");

    }
    const verified = await db.transaction(async tx => {
      if (invitationToken) await redeemStudentInvitation(tx, invitationToken, user.id, email);
      const [updatedUser] = await tx
        .update(users)
        .set({
          emailVerified: true,
          emailVerifiedAt: new Date(),
          updatedAt: new Date(),
        })
        .where(and(eq(users.id, user.id), eq(users.email, email), eq(users.emailVerified, false)))
        .returning({
          id: users.id,
          name: users.name,
          email: users.email,
          role: users.role,
          emailVerified: users.emailVerified,
        });
      if (!updatedUser) throw new AppError("Email verification has changed", 409);
      return updatedUser;
    });
    await deleteVerificationOtp(email);
    return verified;
}
