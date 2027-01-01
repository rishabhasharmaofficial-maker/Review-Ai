import { createHash, createHmac, timingSafeEqual } from "node:crypto";

// Hosted production always requires MFA. Local development can opt in.
export function adminMfaRequired() {
  return process.env.NODE_ENV !== "development" || process.env.REVIEWAI_ADMIN_MFA_REQUIRED === "true";
}

function decodeSecret(value: string) {
  if (!/^[A-Z2-7]{32}$/.test(value)) return null;
  const bytes: number[] = [];
  let buffer = 0, bits = 0;
  for (const char of value) {
    buffer = (buffer << 5) | "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567".indexOf(char);
    bits += 5;
    if (bits >= 8) {
      bits -= 8;
      bytes.push((buffer >> bits) & 255);
      buffer &= (1 << bits) - 1;
    }
  }
  return Buffer.from(bytes);
}

export function adminMfaConfig(email: string) {
  const configuredEmail = process.env.REVIEWAI_ADMIN_MFA_EMAIL?.trim().toLowerCase();
  const secret = process.env.REVIEWAI_ADMIN_TOTP_SECRET?.trim().toUpperCase() ?? "";
  const key = decodeSecret(secret);
  if (!configuredEmail || email !== configuredEmail || !key) return null;
  const marker = createHash("sha256").update("reviewai-admin-mfa:" + configuredEmail + ":" + secret).digest("hex");
  return { key, marker };
}

// RFC 6238: SHA-1, 6 digits, 30-second steps, +/- one step of clock tolerance.
export function matchingStep(key: Buffer, code: string, now = Date.now()) {
  if (!/^\d{6}$/.test(code)) return null;
  const step = Math.floor(now / 30000);
  const supplied = Buffer.from(code);
  for (const candidate of [step + 1, step, step - 1]) {
    if (candidate < 0) continue;
    const counter = Buffer.alloc(8);
    counter.writeBigUInt64BE(BigInt(candidate));
    const digest = createHmac("sha1", key).update(counter).digest();
    const offset = digest[digest.length - 1] & 15;
    const expected = String((digest.readUInt32BE(offset) & 0x7fffffff) % 1000000).padStart(6, "0");
    if (timingSafeEqual(supplied, Buffer.from(expected))) return candidate;
  }
  return null;
}
