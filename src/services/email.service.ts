import nodemailer from "nodemailer";
import { env } from "../config/env.js";

const port = Number(env.SMTP_PORT);

const transporter = nodemailer.createTransport({
  host: env.SMTP_HOST,
  port,
  secure: port === 465, // true for 465, false for other ports (e.g., 587 uses STARTTLS)
  auth: {
    user: env.SMTP_USER,
    pass: env.SMTP_PASSWORD,
  },
});

interface SendVerificationEmailInput {
  to: string;
  otp: string;
}

export async function sendVerificationEmail({
  to,
  otp,
}: SendVerificationEmailInput): Promise<void> {
  try {
    await transporter.sendMail({
      from: env.EMAIL_FROM,
      to,
      subject: "Verify your email",
      text: `Your verification OTP is ${otp}. It expires in 2 minutes.`,
      html: `
        <div style="font-family: Arial, sans-serif; padding: 20px;">
          <h2>Verify your email</h2>
          <p>Use the following OTP to verify your account:</p>
          <h1 style="letter-spacing: 4px; color: #4A90E2;">${otp}</h1>
          <p>This OTP will expire in 5 minutes.</p>
          <p>If you did not request this, please ignore this email.</p>
        </div>
      `,
    });
  } catch (error) {
    console.error(`Failed to send verification email to ${to}:`, error);
    throw new Error("Could not send verification email. Please try again later.");
  }
}

interface SendPasswordResetEmailInput {
  to: string;
  otp: string;
}

export async function sendPasswordResetEmail({
  to,
  otp,
}: SendPasswordResetEmailInput): Promise<void> {
  try {
    await transporter.sendMail({
      from: env.EMAIL_FROM,
      to,
      subject: "Reset your password",
      text: `Your password reset OTP is ${otp}. It expires in 2 minutes.`,
      html: `
        <div style="font-family: Arial, sans-serif; padding: 20px;">
          <h2>Reset your password</h2>
          <p>Use the following OTP to reset your password:</p>
          <h1 style="letter-spacing: 4px; color: #4A90E2;">${otp}</h1>
          <p>This OTP will expire in 10 minutes.</p>
          <p>If you did not request this, please ignore this email.</p>
        </div>
      `,
    });
  } catch (error) {
    console.error(`Failed to send password reset email to ${to}:`, error);
    throw new Error("Could not send password reset email. Please try again later.");
  }
}

export async function sendStudentInvitationEmail(email: string, adminName: string, token: string) {
  const link = new URL("/auth/register", env.CORS_ORIGIN);
  link.hash = new URLSearchParams({ invitation: token, email }).toString();
  await transporter.sendMail({
    from: env.EMAIL_FROM,
    to: email,
    subject: "Student registration invitation",
    text: `${adminName} invited you to register as their student. Open ${link.href} and verify your email within seven days to join.`,
  });
}

export async function sendAdminInvitationEmail(email: string, token: string) {
  const link = new URL("/auth/register", env.CORS_ORIGIN);
  link.hash = new URLSearchParams({ adminInvitation: token, email }).toString();
  await transporter.sendMail({
    from: env.EMAIL_FROM, to: email, subject: "Administrator invitation",
    text: `You have been invited to join Test System as an administrator. Set up your account within seven days at ${link.href}`,
  });
}
