import { eq, and, ne } from "drizzle-orm";
import argon2 from "argon2";
import { db } from "../../config/db.js";
import { users} from "../../db/schema.js";
import type { CreateUserInput, LoginInput, UpdateUserInput, UserStatus } from "./user.types.js";
import { generateOtp } from "../../utils/generateOtp.js";
import { saveVerificationOtp, savePasswordResetOtp, getPasswordResetOtp, deletePasswordResetOtp } from "./otp.service.js";
import { sendVerificationEmail, sendPasswordResetEmail } from "../../services/email.service.js";
import { signAuthToken } from "../../utils/jwt.js";
import { AppError } from "../../utils/appError.js";


async function sendOtpEmail(email: string): Promise<string> {
  const otp = generateOtp();
  await saveVerificationOtp(email, otp);
  await sendVerificationEmail({ to: email, otp });
  return otp;
}

export async function createUser(data: CreateUserInput) {
  const existingUser = await db.query.users.findFirst({
    where: eq(users.email, data.email),
  });

  if (existingUser) {
    if (existingUser.emailVerified) {
      throw new Error("User with this email already exists");
    }

    await sendOtpEmail(data.email);

    return {
      user: {
        id: existingUser.id,
        name: existingUser.name,
        email: existingUser.email,
        status: existingUser.status,
        emailVerified: existingUser.emailVerified,
        createdAt: existingUser.createdAt,
      },
      otpResent: true,
    };
  }

  const [user] = await db
    .insert(users)
    .values({
      name: data.name,
      email: data.email,
      passwordHash: data.passwordHash,
    })
    .returning({
      id: users.id,
      name: users.name,
      email: users.email,
      status: users.status,
      emailVerified: users.emailVerified,
      createdAt: users.createdAt,
    });

  await sendOtpEmail(data.email);

  return { user, otpResent: false };
}


//login user 
export async function loginUser(data:  LoginInput){
  const user  = await db.query.users.findFirst({
    where: eq(users.email, data.email)
  })
  if(!user){
    throw new Error("Invalid email or password");
  }

  //check email verification
  if(!user.emailVerified){
    throw new Error("Please verify your  email before logging in ")
  }

  if(user.status!== "ACTIVE"){
    throw new Error(
      "Your account is not active",
    );
  }

  const passwordValid = await argon2.verify(user.passwordHash, data.password);
  if(!passwordValid){
    throw new Error("Invalid email or password");
  }

  const token = await signAuthToken(user);

  return {
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      status: user.status,
      emailVerified: user.emailVerified,
      createdAt: user.createdAt,
    },
    token,
  };
}


//update user 

export async function updateUser(
  userId: string,
  data: UpdateUserInput,
) {
  // Check if email is being changed
  if (data.email) {
    const existingUser =
      await db.query.users.findFirst({
        where: and(
          eq(users.email, data.email),
          ne(users.id, userId),
        ),
      });

    if (existingUser) {
      throw new Error(
        "User with this email already exists",
      );
    }
  }

  // Check if phone is being changed
  if (data.phone) {
    const existingUser =
      await db.query.users.findFirst({
        where: and(
          eq(users.phone, data.phone),
          ne(users.id, userId),
        ),
      });

    if (existingUser) {
      throw new Error(
        "User with this phone already exists",
      );
    }
  }

  const [updatedUser] = await db
    .update(users)
    .set({
      ...data,
      updatedAt: new Date(),
    })
    .where(eq(users.id, userId))
    .returning({
      id: users.id,
      name: users.name,
      email: users.email,
      role: users.role,
      status: users.status,
      phone: users.phone,
      emailVerified: users.emailVerified,
      createdAt: users.createdAt,
      updatedAt: users.updatedAt,
    });

  if (!updatedUser) {
    throw new Error("User not found");
  }

  return updatedUser;
}

//get all users
export async function getAllUsers() {
  return db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      phone: users.phone,
      role: users.role,
      status: users.status,
      emailVerified: users.emailVerified,
      createdAt: users.createdAt,
      updatedAt: users.updatedAt,
    })
    .from(users)
    .orderBy(users.createdAt);
}



export async function updateUserStatus(userId: string, status: UserStatus){
  const [updatedUser] = await db.update(users)
    .set({status, updatedAt: new Date()})
    .where(eq(users.id, userId))
    .returning({
      id: users.id,
      name: users.name,
      email: users.email,
      role: users.role,
      status: users.status,
      emailVerified: users.emailVerified,
      updatedAt: users.updatedAt
    })

    if(!updatedUser){
      throw new Error("User not found ");
    }

    return updatedUser;
}

//Delete user 
export async function deleteUser(userId: string){
  const [deletedUser ] = await db 
     .delete(users)
     .where(eq(users.id, userId))
     .returning({
      id: users.id,
      name: users.name,
      email: users.email,
      role: users.role
     });

     if(!deletedUser){
      throw new Error("User not found");
      
     }
     return deletedUser;
}

//Forgot password - send reset OTP to email
export async function requestPasswordReset(email: string) {
  const user = await db.query.users.findFirst({
    where: eq(users.email, email),
  });

  if (!user) {
    throw new AppError("User not found");
  }

  const otp = generateOtp();
  await savePasswordResetOtp(email, otp);
  await sendPasswordResetEmail({ to: email, otp });
}

//Reset password - verify OTP and set new password
export async function resetPassword(email: string, otp: string, newPassword: string) {
  const user = await db.query.users.findFirst({
    where: eq(users.email, email),
  });

  if (!user) {
    throw new AppError("User not found");
  }

  const storedOtp = await getPasswordResetOtp(email);

  if (!storedOtp) {
    throw new AppError("OTP expired or does not exist");
  }

  if (storedOtp !== otp) {
    throw new AppError("Invalid OTP");
  }

  const passwordHash = await argon2.hash(newPassword);

  const [updatedUser] = await db
    .update(users)
    .set({
      passwordHash,
      updatedAt: new Date(),
    })
    .where(eq(users.id, user.id))
    .returning({
      id: users.id,
      email: users.email,
      updatedAt: users.updatedAt,
    });

  await deletePasswordResetOtp(email);

  if (!updatedUser) {
    throw new AppError("Failed to reset password");
  }

  return updatedUser;
}

//Change password - authenticated user changes their own password
export async function changePassword(userId: string, currentPassword: string, newPassword: string) {
  const user = await db.query.users.findFirst({
    where: eq(users.id, userId),
  });

  if (!user) {
    throw new AppError("User not found");
  }

  const passwordValid = await argon2.verify(user.passwordHash, currentPassword);

  if (!passwordValid) {
    throw new AppError("Current password is incorrect");
  }

  const passwordHash = await argon2.hash(newPassword);

  const [updatedUser] = await db
    .update(users)
    .set({
      passwordHash,
      updatedAt: new Date(),
    })
    .where(eq(users.id, userId))
    .returning({
      id: users.id,
      email: users.email,
      updatedAt: users.updatedAt,
    });

  if (!updatedUser) {
    throw new AppError("Failed to change password");
  }

  return updatedUser;
}