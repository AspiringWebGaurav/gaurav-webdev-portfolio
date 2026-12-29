import crypto from "crypto";
import { ECOSYSTEM_APPS, type EcosystemAppKey } from "./app-admin";

function getOtpSecret(appKey: EcosystemAppKey): string {
  return (
    process.env.ADMIN_OTP_SECRET ||
    process.env.ADMIN_SESSION_SECRET ||
    process.env.FIREBASE_ADMIN_PRIVATE_KEY ||
    ECOSYSTEM_APPS[appKey].otpSecretFallback
  );
}

export function computeAppOtpHmac(
  otp: string,
  salt: string,
  appKey: EcosystemAppKey
): string {
  return crypto
    .createHmac("sha256", getOtpSecret(appKey))
    .update(`${otp.trim()}_${salt.trim()}`)
    .digest("hex");
}
