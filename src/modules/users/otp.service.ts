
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