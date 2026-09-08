/**
 * Runtime configuration for the paid-consultation + emergency features.
 *
 * Every value is read from server environment variables at call time
 * (never at module scope, never in the browser bundle).
 *
 * TEST MODE  — no Razorpay / telephony credentials configured (or
 *              HEARTCARE_MODE=test). Payments and call-status transitions are
 *              simulated deterministically on the server so the whole UI can
 *              be exercised without spending money or placing real calls.
 * REAL MODE  — Razorpay orders + signature verification and Exotel
 *              number-masked calls between two verified phone numbers.
 */

export interface RazorpayConfig {
  keyId: string;
  keySecret: string;
}

export interface ExotelConfig {
  sid: string;
  apiKey: string;
  apiToken: string;
  subdomain: string;
  callerId: string;
}

export function readRazorpayConfig(): RazorpayConfig | null {
  const keyId = process.env["RAZORPAY_KEY_ID"];
  const keySecret = process.env["RAZORPAY_KEY_SECRET"];
  if (!keyId || !keySecret) return null;
  return { keyId, keySecret };
}

export function readExotelConfig(): ExotelConfig | null {
  const sid = process.env["EXOTEL_SID"];
  const apiKey = process.env["EXOTEL_API_KEY"];
  const apiToken = process.env["EXOTEL_API_TOKEN"];
  const callerId = process.env["EXOTEL_CALLER_ID"];
  const subdomain = process.env["EXOTEL_SUBDOMAIN"] ?? "api.exotel.com";
  if (!sid || !apiKey || !apiToken || !callerId) return null;
  return { sid, apiKey, apiToken, subdomain, callerId };
}

export type RuntimeMode = "test" | "real";

export function resolveMode(): RuntimeMode {
  const forced = (process.env["HEARTCARE_MODE"] ?? "").trim().toLowerCase();
  if (forced === "test") return "test";
  if (forced === "real") return "real";
  return readRazorpayConfig() && readExotelConfig() ? "real" : "test";
}

export function callbackSecret(): string {
  return process.env["TELEPHONY_CALLBACK_SECRET"] ?? "";
}

/** Public site origin used to build the telephony status-callback URL. */
export function publicOrigin(fallback: string): string {
  return (process.env["PUBLIC_SITE_URL"] ?? fallback).replace(/\/+$/, "");
}

/** E.164 validation — the only phone format we ever hand to a provider. */
export const E164 = /^\+[1-9]\d{7,14}$/;

export function normalisePhone(raw: string): string | null {
  const trimmed = raw.replace(/[\s()\-.]/g, "");
  const withPlus = trimmed.startsWith("+")
    ? trimmed
    : /^[6-9]\d{9}$/.test(trimmed)
      ? `+91${trimmed}`
      : trimmed;
  return E164.test(withPlus) ? withPlus : null;
}

export function maskPhone(phone: string): string {
  return phone.length < 6 ? "•••" : `${phone.slice(0, 3)}••••••${phone.slice(-2)}`;
}

async function hmacSha256Hex(secret: string, payload: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(payload));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function timingSafeEqualHex(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

/* ------------------------------------------------------------------ */
/* Razorpay                                                            */
/* ------------------------------------------------------------------ */

export async function createRazorpayOrder(opts: {
  amountInr: number;
  receipt: string;
  notes: Record<string, string>;
}): Promise<{ id: string; amount: number; currency: string; keyId: string }> {
  const cfg = readRazorpayConfig();
  if (!cfg) throw new Error("Payments are not configured");
  const auth = btoa(`${cfg.keyId}:${cfg.keySecret}`);
  const res = await fetch("https://api.razorpay.com/v1/orders", {
    method: "POST",
    headers: { Authorization: `Basic ${auth}`, "content-type": "application/json" },
    body: JSON.stringify({
      amount: opts.amountInr * 100,
      currency: "INR",
      receipt: opts.receipt,
      notes: opts.notes,
      payment_capture: 1,
    }),
    signal: AbortSignal.timeout(15_000),
  });
  if (!res.ok) {
    console.error("razorpay order failed", res.status, await res.text());
    throw new Error("Could not start the payment. Please try again.");
  }
  const json = (await res.json()) as { id: string; amount: number; currency: string };
  return { id: json.id, amount: json.amount, currency: json.currency, keyId: cfg.keyId };
}

export async function verifyRazorpaySignature(opts: {
  orderId: string;
  paymentId: string;
  signature: string;
}): Promise<boolean> {
  const cfg = readRazorpayConfig();
  if (!cfg) return false;
  const expected = await hmacSha256Hex(cfg.keySecret, `${opts.orderId}|${opts.paymentId}`);
  return timingSafeEqualHex(expected, opts.signature.toLowerCase());
}

/* ------------------------------------------------------------------ */
/* Exotel telephony                                                    */
/* ------------------------------------------------------------------ */

function exotelBase(cfg: ExotelConfig) {
  return `https://${encodeURIComponent(cfg.apiKey)}:${encodeURIComponent(cfg.apiToken)}@${cfg.subdomain}/v1/Accounts/${cfg.sid}`;
}

/**
 * Bridge two real phone numbers. Neither party sees the other's number —
 * both legs display the Exotel virtual number (CallerId).
 */
export async function exotelConnectCall(opts: {
  fromPhone: string;
  toPhone: string;
  timeLimitSeconds: number;
  statusCallbackUrl: string;
}): Promise<{ callId: string; status: string }> {
  const cfg = readExotelConfig();
  if (!cfg) throw new Error("Calling is not configured");
  const body = new URLSearchParams({
    From: opts.fromPhone,
    To: opts.toPhone,
    CallerId: cfg.callerId,
    CallType: "trans",
    TimeLimit: String(opts.timeLimitSeconds),
    StatusCallback: opts.statusCallbackUrl,
    StatusCallbackContentType: "application/json",
  });
  const res = await fetch(`${exotelBase(cfg)}/Calls/connect.json`, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body,
    signal: AbortSignal.timeout(15_000),
  });
  const text = await res.text();
  if (!res.ok) {
    console.error("exotel connect failed", res.status, text);
    throw new Error("The calling service could not connect this call.");
  }
  const json = JSON.parse(text) as { Call?: { Sid?: string; Status?: string } };
  const callId = json.Call?.Sid;
  if (!callId) throw new Error("The calling service did not return a call id.");
  return { callId, status: json.Call?.Status ?? "initiated" };
}

export async function exotelSendSms(opts: { to: string; body: string }): Promise<boolean> {
  const cfg = readExotelConfig();
  if (!cfg) return false;
  const res = await fetch(`${exotelBase(cfg)}/Sms/send.json`, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ From: cfg.callerId, To: opts.to, Body: opts.body }),
    signal: AbortSignal.timeout(15_000),
  });
  if (!res.ok) console.error("exotel sms failed", res.status, await res.text());
  return res.ok;
}

/** Map any provider status string onto our own call-status vocabulary. */
export function normaliseCallStatus(raw: string | null | undefined): string {
  const s = (raw ?? "").trim().toLowerCase();
  if (["queued", "initiated", "created"].includes(s)) return "initiated";
  if (["ringing", "in-progress-ringing"].includes(s)) return "ringing";
  if (["answered", "in-progress"].includes(s)) return "answered";
  if (["connected", "bridged"].includes(s)) return "connected";
  if (["completed", "complete", "success"].includes(s)) return "completed";
  if (["busy"].includes(s)) return "busy";
  if (["no-answer", "noanswer", "no_answer"].includes(s)) return "no-answer";
  if (["failed", "failure", "canceled", "cancelled"].includes(s)) return "failed";
  return "initiated";
}

export { hmacSha256Hex, timingSafeEqualHex };
