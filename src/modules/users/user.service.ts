import { eq, and, isNull, ne } from "drizzle-orm";
import bcrypt from "bcryptjs";
import { db } from "../../config/db.js";
import { adminStudentAssignments, users} from "../../db/index.js";
import type { CreateUserInput, LoginInput, UpdateUserInput, UserStatus } from "./user.types.js";
import { generateOtp } from "../../utils/generateOtp.js";
import { saveVerificationOtp, savePasswordResetOtp, getPasswordResetOtp, deletePasswordResetOtp } from "./otp.service.js";
import { sendVerificationEmail, sendPasswordResetEmail } from "../../services/email.service.js";
import { deleteImage } from "../../services/cloudinary.service.js";
import { AppError } from "../../utils/appError.js";
import { issueAuthTokens, revokeUserRefreshTokens } from "./auth-token.service.js";
import {
  assertCanAccessStudent,
  assertCanManageStudent,
  getStudentScope,
  type AccessActor,
} from "../admin/student-access.service.js";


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
      throw new AppError("User with this email already exists", 409);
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
  if (!user) {
    throw new AppError("Invalid email or password", 401);
  }

  if (user.passwordHash.startsWith("$argon2")) {
    throw new AppError(
      "Your password must be reset before you can log in",
      401,
    );
  }

  const passwordValid = await bcrypt.compare(data.password, user.passwordHash);
  if (!passwordValid) {
    throw new AppError("Invalid email or password", 401);
  }

  if (!user.emailVerified) {
    throw new AppError("Please verify your email before logging in", 403);
  }

  if (user.status !== "ACTIVE") {
    throw new AppError("Your account is not active", 403);
  }

  const tokens = await issueAuthTokens(user);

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
    ...tokens,
  };
}


//update user 

export async function updateUser(
  userId: string,
  data: UpdateUserInput,
  avatar?: { url: string; publicId: string },
  actor?: AccessActor,
) {
  if (!actor) {
    throw new AppError("Authentication required", 401);
  }
  await assertCanAccessStudent(actor, userId);

  const currentUser = await db.query.users.findFirst({
    where: eq(users.id, userId),
    columns: { id: true, avatarPublicId: true },
  });

  if (!currentUser) {
    throw new AppError("User not found", 404);
  }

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
      throw new AppError("User with this email already exists", 409);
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
      throw new AppError("User with this phone already exists", 409);
    }
  }

  const [updatedUser] = await db
    .update(users)
    .set({
      ...data,
      ...(avatar
        ? { avatar: avatar.url, avatarPublicId: avatar.publicId }
        : {}),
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
      avatar: users.avatar,
      emailVerified: users.emailVerified,
      createdAt: users.createdAt,
      updatedAt: users.updatedAt,
    });

  if (!updatedUser) {
    throw new AppError("User not found", 404);
  }

  // Remove the replaced avatar from cloudinary only after the new one is stored
  if (avatar && currentUser.avatarPublicId) {
    try {
      await deleteImage(currentUser.avatarPublicId);
    } catch (error) {
      console.error("Failed to delete previous avatar", error);
    }
  }

  return updatedUser;
}

//get currently logged in user profile
export async function getMe(userId: string) {
  const user = await db.query.users.findFirst({
    where: eq(users.id, userId),
    columns: {
      id: true,
      name: true,
      email: true,
      phone: true,
      role: true,
      status: true,
      avatar: true,
      emailVerified: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  if (!user) {
    throw new AppError("User not found", 404);
  }

  return user;
}

//get all users
export async function getAllUsers(actor: AccessActor, role?: typeof users.$inferSelect.role) {
  if (actor.role !== "ADMIN" && actor.role !== "SUPER_ADMIN") {
    throw new AppError("You do not have permission to list users", 403);
  }

  const isAdmin = actor.role === "ADMIN";
  if (isAdmin && role && role !== "STUDENT") {
    throw new AppError("Only a super admin can list administrators", 403);
  }
  return db
    .select({
      ...(role === "ADMIN" && { assignedStudentCount: db.$count(adminStudentAssignments, and(
        eq(adminStudentAssignments.adminId, users.id), isNull(adminStudentAssignments.endedAt),
      )) }),
      id: users.id,
      name: users.name,
      email: users.email,
      phone: users.phone,
      role: users.role,
      status: users.status,
      avatar: users.avatar,
      emailVerified: users.emailVerified,
      createdAt: users.createdAt,
      updatedAt: users.updatedAt,
    })
    .from(users)
    .where(
      isAdmin
        ? and(
            eq(users.role, "STUDENT"),
            getStudentScope(actor, users.id),
          )
        : role && eq(users.role, role),
    )
    .orderBy(users.createdAt);
}



export async function updateUserStatus(
  userId: string,
  status: UserStatus,
  actor: AccessActor,
) {
  if (actor.role === "ADMIN") {
    await assertCanManageStudent(actor, userId);
  } else if (actor.role !== "SUPER_ADMIN") {
    throw new AppError("You do not have permission to change user status", 403);
  }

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
      throw new AppError("User not found", 404);
    }

    if (status !== "ACTIVE") {
      await revokeUserRefreshTokens(userId);
    }

    return updatedUser;
}

//Delete user 
export async function deleteUser(userId: string, actor: AccessActor) {
  if (actor.role === "ADMIN") {
    await assertCanManageStudent(actor, userId);
  } else if (actor.role !== "SUPER_ADMIN") {
    throw new AppError("You do not have permission to delete users", 403);
  }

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
      throw new AppError("User not found", 404);
      
     }

     await revokeUserRefreshTokens(userId);

     return deletedUser;
}

export async function updateUserRole(
  userId: string,
  role: "SUPER_ADMIN" | "ADMIN" | "STUDENT",
  actor: AccessActor,
) {
  if (actor.role !== "SUPER_ADMIN") {
    throw new AppError("Only a super admin can change user roles", 403);
  }
  if (actor.id === userId) {
    throw new AppError("You cannot change your own role", 400);
  }

  const updatedUser = await db.transaction(async (tx) => {
    const [currentUser] = await tx
      .select({ role: users.role })
      .from(users)
      .where(eq(users.id, userId))
      .for("update");

    if (!currentUser) {
      throw new AppError("User not found", 404);
    }

    const [user] = await tx
      .update(users)
      .set({ role, updatedAt: new Date() })
      .where(eq(users.id, userId))
      .returning({
        id: users.id,
        name: users.name,
        email: users.email,
        role: users.role,
        status: users.status,
        updatedAt: users.updatedAt,
      });

    if (currentUser.role === "STUDENT" && role !== "STUDENT") {
      await tx
        .update(adminStudentAssignments)
        .set({ endedAt: new Date() })
        .where(
          and(
            eq(adminStudentAssignments.studentId, userId),
            isNull(adminStudentAssignments.endedAt),
          ),
        );
    }

    if (currentUser.role === "ADMIN" && role !== "ADMIN") {
      await tx
        .update(adminStudentAssignments)
        .set({ endedAt: new Date() })
        .where(
          and(
            eq(adminStudentAssignments.adminId, userId),
            isNull(adminStudentAssignments.endedAt),
          ),
        );
    }

    return user;
  });

  await revokeUserRefreshTokens(userId);
  return updatedUser;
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

  const passwordHash = await bcrypt.hash(newPassword, 12);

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

  await revokeUserRefreshTokens(user.id);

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

  if (user.passwordHash.startsWith("$argon2")) {
    throw new AppError(
      "Your password must be reset before you can change it",
      401,
    );
  }

  const passwordValid = await bcrypt.compare(currentPassword, user.passwordHash);

  if (!passwordValid) {
    throw new AppError("Current password is incorrect");
  }

  const passwordHash = await bcrypt.hash(newPassword, 12);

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

  await revokeUserRefreshTokens(userId);

  return updatedUser;
}
