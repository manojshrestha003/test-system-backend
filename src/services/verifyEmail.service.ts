import { eq } from "drizzle-orm";

import { db } from "../config/db.js";

import { users } from "../db/schema.js";

import { getVerificationOtp, deleteVerificationOtp } from "../modules/users/otp.service.js";

export async function verifyEmail(email: string, otp: string){
    const user  = await db.query.users.findFirst({
        where: eq(users.email, email)
    })

    if(!user){
        throw new Error("User not found");
    }

    if(user.emailVerified){
        throw new Error("Email already verified");
    }
    
    const storedOtp = await getVerificationOtp(email);

    if(!storedOtp){
        throw new Error("Otp expired or does not exist ");
    }

    if(storedOtp !==otp){
        throw new Error("Envalid otp")

    }
    const [updatedUser] = await db
        .update(users)
        .set({
          emailVerified: true,
          emailVerifiedAt: new Date(),
          updatedAt: new Date(),
        })
        .where(eq(users.id, user.id))
        .returning({
          id: users.id,
          name: users.name,
          email: users.email,
          role: users.role,
          emailVerified: users.emailVerified,
        });
    
      await deleteVerificationOtp(email);
    
      if(!updatedUser){
        throw new Error("Failed to verify email");
      }

      return updatedUser;



}