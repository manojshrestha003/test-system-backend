
import { redis } from "../../config/redis.js";

const OTP_EXPIRATION_SECONDS = 5*60;

function getOtpKey (email: string){
    return `auth:email-verification:${email.toLowerCase()}`
}


export async function saveVerificationOtp (email: string, otp: string){
    const key = getOtpKey(email)

    await redis.set(key, otp,{
        EX: OTP_EXPIRATION_SECONDS
    })
}

export async function getVerificationOtp(email: string){
    const key = getOtpKey(email);
     return redis.get(key)
}


export async function deleteVerificationOtp(email: string){
    const key =  getOtpKey(email);
     await redis.del(key)
}

const PASSWORD_RESET_EXPIRATION_SECONDS = 10 * 60;

function getPasswordResetKey(email: string){
    return `auth:password-reset:${email.toLowerCase()}`
}

export async function savePasswordResetOtp(email: string, otp: string){
    const key = getPasswordResetKey(email)

    await redis.set(key, otp,{
        EX: PASSWORD_RESET_EXPIRATION_SECONDS
    })
}

export async function getPasswordResetOtp(email: string){
    const key = getPasswordResetKey(email);
     return redis.get(key)
}

export async function deletePasswordResetOtp(email: string){
    const key =  getPasswordResetKey(email);
     await redis.del(key)
}