import { shopifyRequest } from "./client.js";

export async function requestReset(value) {
  const input = value.trim();
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input)) {
    const data = await shopifyRequest(`mutation($email: String!) {
      customerRecover(email: $email) { customerUserErrors { code } }
    }`, { email: input }).catch(() => null);
    const errors = data?.customerRecover?.customerUserErrors;
    if (!errors || errors.some(e => e.code !== "UNIDENTIFIED_CUSTOMER" && e.code !== "CUSTOMER_NOT_FOUND")) {
      throw new Error("Unable to request a reset right now. Please try again later.");
    }
    return;
  }
  const phone = input.replace(/[\s()-]/g, "").replace(/^00/, "+").replace(/^0/, "+44");
  if (!/^\+[1-9]\d{7,14}$/.test(phone)) {
    throw new Error("Enter a valid email or mobile number. Include the country code for numbers outside the UK.");
  }
  const base = (import.meta.env.VITE_RECOVERY_URL || "").replace(/\/$/, "");
  const response = await fetch(base + "/api/recover-phone", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ phone }), signal: AbortSignal.timeout(15000),
  }).catch(() => null);
  if (response?.status !== 202) throw new Error("Mobile recovery is unavailable. Please use your registered email or try again later.");
}
