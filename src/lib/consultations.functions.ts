import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

/* ------------------------------------------------------------------ */
/* Shared shapes                                                       */
/* ------------------------------------------------------------------ */

export interface ConsultationView {
  id: string;
  doctorName: string;
  durationMinutes: number;
  amountInr: number;
  mode: "test" | "real";
  paymentStatus: string;
  callStatus: string;
  status: string;
  failureReason: string | null;
  remainingSeconds: number;
  startedAt: string | null;
  endedAt: string | null;
  createdAt: string;
}

const Uuid = z.string().uuid();

/** Doctor phone numbers remain server-only in the private schema. */
type PrivateClient = { schema: (name: string) => any };
const privateSchema = (client: unknown) => (client as PrivateClient).schema("private");

/* ------------------------------------------------------------------ */
/* Phone verification                                                  */
/* ------------------------------------------------------------------ */

export const requestPhoneVerification = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { phone: string }) =>
    z.object({ phone: z.string().trim().min(6).max(20) }).parse(input),
  )
  .handler(async ({ data, context }) => {
    const rt = await import("./heartcare-runtime.server");
    const phone = rt.normalisePhone(data.phone);
    if (!phone) {
      return { ok: false as const, error: "Invalid mobile number. Enter a 10-digit Indian number or +91XXXXXXXXXX." };
    }

    const mode = rt.resolveMode();
    if (mode === "real" && !rt.readExotelConfig()) {
      return { ok: false as const, error: "Phone verification service is not configured yet." };
    }

    const { data: existing } = await context.supabase
      .from("phone_verifications")
      .select("last_sent_at")
      .eq("user_id", context.userId)
      .maybeSingle();
    const lastSentAt = existing?.last_sent_at ? new Date(existing.last_sent_at).getTime() : 0;
    const waitSeconds = Math.ceil((lastSentAt + 30_000 - Date.now()) / 1000);
    if (waitSeconds > 0) {
      return { ok: false as const, error: `Please wait ${waitSeconds} seconds before requesting another code.` };
    }

    const code = String(Math.floor(100000 + Math.random() * 900000));
    const codeHash = await rt.hmacSha256Hex(context.userId, code);

    const { error } = await context.supabase.from("phone_verifications").upsert({
      user_id: context.userId,
      phone_e164: phone,
      code_hash: codeHash,
      attempts: 0,
      expires_at: new Date(Date.now() + 10 * 60_000).toISOString(),
      last_sent_at: new Date().toISOString(),
    });
    if (error) {
      console.error("phone verification record failed", { code: error.code, message: error.message });
      return { ok: false as const, error: "Unable to prepare verification. Please try again." };
    }

    if (mode === "real") {
      try {
        const sent = await rt.exotelSendSms({
          to: phone,
          body: `${code} is your HeartCare verification code. It expires in 10 minutes.`,
        });
        if (!sent) throw new Error("provider_rejected_sms");
      } catch (error) {
        console.error("phone verification provider failed", error instanceof Error ? error.message : "unknown error");
        await context.supabase.from("phone_verifications").delete().eq("user_id", context.userId);
        return { ok: false as const, error: "Unable to send verification code. Please check your mobile number and try again." };
      }
      return { ok: true as const, mode, phone: rt.maskPhone(phone), testCode: null };
    }
    // TEST MODE: no SMS is sent — the code is returned for local testing only.
    return { ok: true as const, mode, phone: rt.maskPhone(phone), testCode: code };
  });

export const confirmPhoneVerification = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { code: string }) =>
    z.object({ code: z.string().trim().regex(/^\d{6}$/) }).parse(input),
  )
  .handler(async ({ data, context }) => {
    const rt = await import("./heartcare-runtime.server");
    const { data: row } = await context.supabase
      .from("phone_verifications")
      .select("phone_e164, code_hash, attempts, expires_at")
      .eq("user_id", context.userId)
      .maybeSingle();

    if (!row) return { ok: false as const, error: "Request a new code." };
    if (new Date(row.expires_at).getTime() < Date.now()) {
      return { ok: false as const, error: "That code has expired. Request a new one." };
    }
    if (row.attempts >= 5) return { ok: false as const, error: "Too many attempts. Request a new code." };

    const hash = await rt.hmacSha256Hex(context.userId, data.code);
    if (!rt.timingSafeEqualHex(hash, row.code_hash)) {
      await context.supabase
        .from("phone_verifications")
        .update({ attempts: row.attempts + 1 })
        .eq("user_id", context.userId);
      return { ok: false as const, error: "That code is not correct." };
    }

    const { error: profileError } = await context.supabase
      .from("profiles")
      .update({ phone: row.phone_e164, phone_verified: true, phone_verified_at: new Date().toISOString() })
      .eq("id", context.userId);
    if (profileError) {
      console.error("phone verification profile update failed", { code: profileError.code, message: profileError.message });
      return { ok: false as const, error: "Your number could not be verified. Please try again." };
    }
    await context.supabase.from("phone_verifications").delete().eq("user_id", context.userId);

    return { ok: true as const, phone: rt.maskPhone(row.phone_e164) };
  });

export const getConsultationContext = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const rt = await import("./heartcare-runtime.server");
    const { data } = await context.supabase
      .from("profiles")
      .select("phone, phone_verified")
      .eq("id", context.userId)
      .maybeSingle();
    return {
      mode: rt.resolveMode(),
      phoneVerified: Boolean(data?.phone_verified),
      phone: data?.phone ? rt.maskPhone(data.phone) : null,
    };
  });

/* ------------------------------------------------------------------ */
/* Payment → session → call                                            */
/* ------------------------------------------------------------------ */

export const createConsultationOrder = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { doctorId: string; durationMinutes: number }) =>
    z
      .object({ doctorId: Uuid, durationMinutes: z.union([z.literal(15), z.literal(30)]) })
      .parse(input),
  )
  .handler(async ({ data, context }) => {
    const rt = await import("./heartcare-runtime.server");
    const mode = rt.resolveMode();

    if (mode === "real" && (!rt.readRazorpayConfig() || !rt.readExotelConfig())) {
      return {
        ok: false as const,
        error: "Real consultations are not configured yet. Please configure the payment and calling services.",
      };
    }

    const { data: profile } = await context.supabase
      .from("profiles")
      .select("phone, phone_verified")
      .eq("id", context.userId)
      .maybeSingle();
    if (!profile?.phone_verified || !profile.phone) {
      return { ok: false as const, error: "Verify your phone number before booking a call." };
    }

    const { data: doctor } = await context.supabase
      .from("doctors")
      .select("id, name, fee_call_15_inr, fee_call_30_inr, active")
      .eq("id", data.doctorId)
      .maybeSingle();
    if (!doctor || !doctor.active) {
      return { ok: false as const, error: "That doctor is not available right now." };
    }

    const amountInr = data.durationMinutes === 15 ? doctor.fee_call_15_inr : doctor.fee_call_30_inr;
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    let orderId: string;
    let checkoutKeyId: string | null = null;
    if (mode === "real") {
      const order = await rt.createRazorpayOrder({
        amountInr,
        receipt: `hc_${Date.now().toString(36)}`,
        notes: { doctor: doctor.name, minutes: String(data.durationMinutes) },
      });
      orderId = order.id;
      checkoutKeyId = order.keyId;
    } else {
      orderId = `test_order_${crypto.randomUUID().replace(/-/g, "").slice(0, 16)}`;
    }

    const { data: session, error } = await supabaseAdmin
      .from("consultation_sessions")
      .insert({
        patient_id: context.userId,
        doctor_id: doctor.id,
        doctor_name: doctor.name,
        duration_minutes: data.durationMinutes,
        amount_inr: amountInr,
        mode,
        payment_order_id: orderId,
        payment_status: "created",
        status: "awaiting_payment",
      })
      .select("id")
      .single();

    if (error || !session) {
      console.error("session insert failed", error);
      return { ok: false as const, error: "Could not start the consultation. Please try again." };
    }

    return {
      ok: true as const,
      mode,
      sessionId: session.id,
      orderId,
      amountInr,
      doctorName: doctor.name,
      checkoutKeyId,
    };
  });

export const verifyConsultationPayment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    (input: { sessionId: string; paymentId?: string; signature?: string; cancelled?: boolean }) =>
      z
        .object({
          sessionId: Uuid,
          paymentId: z.string().trim().min(3).max(120).optional(),
          signature: z.string().trim().min(16).max(256).optional(),
          cancelled: z.boolean().optional(),
        })
        .parse(input),
  )
  .handler(async ({ data, context }) => {
    const rt = await import("./heartcare-runtime.server");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { data: session } = await supabaseAdmin
      .from("consultation_sessions")
      .select("id, patient_id, mode, payment_order_id, payment_status")
      .eq("id", data.sessionId)
      .maybeSingle();
    if (!session || session.patient_id !== context.userId) {
      return { ok: false as const, error: "Consultation not found." };
    }

    if (data.cancelled) {
      await supabaseAdmin
        .from("consultation_sessions")
        .update({ payment_status: "cancelled", status: "cancelled" })
        .eq("id", session.id);
      return { ok: false as const, error: "Payment cancelled." };
    }

    if (session.mode === "real") {
      if (!data.paymentId || !data.signature || !session.payment_order_id) {
        return { ok: false as const, error: "Payment could not be verified." };
      }
      const valid = await rt.verifyRazorpaySignature({
        orderId: session.payment_order_id,
        paymentId: data.paymentId,
        signature: data.signature,
      });
      if (!valid) {
        await supabaseAdmin
          .from("consultation_sessions")
          .update({ payment_status: "failed", status: "failed", failure_reason: "payment_verification_failed" })
          .eq("id", session.id);
        return { ok: false as const, error: "Payment verification failed. You were not charged for a consultation." };
      }
    }

    const paymentId = data.paymentId ?? `test_pay_${crypto.randomUUID().slice(0, 12)}`;
    const { error } = await supabaseAdmin
      .from("consultation_sessions")
      .update({ payment_status: "paid", payment_id: paymentId, status: "ready" })
      .eq("id", session.id);
    if (error) return { ok: false as const, error: "Could not confirm the payment. Please contact support." };

    return { ok: true as const, sessionId: session.id };
  });

/* ------------------------------------------------------------------ */
/* Appointment payment                                                 */
/* ------------------------------------------------------------------ */

export const createAppointmentOrder = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { doctorSlug: string; patientName?: string; patientPhone?: string }) =>
    z
      .object({
        doctorSlug: z.string().trim().min(2).max(80),
        patientName: z.string().trim().max(120).optional(),
        patientPhone: z.string().trim().max(30).optional(),
      })
      .parse(input),
  )
  .handler(async ({ data, context }) => {
    const rt = await import("./heartcare-runtime.server");
    if (!rt.readRazorpayConfig()) {
      return { ok: false as const, error: "Razorpay payment is not configured yet." };
    }

    const { data: doctor } = await context.supabase
      .from("doctors")
      .select("id, slug, name, fee_appointment_inr, active")
      .eq("slug", data.doctorSlug)
      .maybeSingle();
    if (!doctor || !doctor.active) {
      return { ok: false as const, error: "That doctor is not available right now." };
    }

    const { data: profile } = await context.supabase
      .from("profiles")
      .select("full_name, phone")
      .eq("id", context.userId)
      .maybeSingle();
    const { data: latestPrediction } = await context.supabase
      .from("predictions")
      .select("risk_level")
      .eq("user_id", context.userId)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    const order = await rt.createRazorpayOrder({
      amountInr: doctor.fee_appointment_inr,
      receipt: `hc_appt_${Date.now().toString(36)}`,
      notes: { doctor: doctor.name, type: "appointment" },
    });

    const { data: consultation, error } = await context.supabase
      .from("consultations")
      .insert({
        patient_id: context.userId,
        patient_name: data.patientName || profile?.full_name || context.claims.email || null,
        patient_phone: data.patientPhone || profile?.phone || null,
        doctor_id: doctor.id,
        doctor_slug: doctor.slug,
        doctor_name: doctor.name,
        amount_inr: doctor.fee_appointment_inr,
        status: "pending",
        payment_method: "razorpay",
        payment_order_id: order.id,
        payment_status: "created",
        risk_level: latestPrediction?.risk_level ?? null,
      })
      .select("id")
      .single();

    if (error || !consultation) {
      console.error("appointment insert failed", error);
      return { ok: false as const, error: "Could not start the payment. Please try again." };
    }

    return {
      ok: true as const,
      sessionId: consultation.id,
      orderId: order.id,
      amountInr: doctor.fee_appointment_inr,
      doctorName: doctor.name,
      checkoutKeyId: order.keyId,
    };
  });

export const verifyAppointmentPayment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    (input: { consultationId: string; paymentId?: string; signature?: string; cancelled?: boolean }) =>
      z
        .object({
          consultationId: Uuid,
          paymentId: z.string().trim().min(3).max(120).optional(),
          signature: z.string().trim().min(16).max(256).optional(),
          cancelled: z.boolean().optional(),
        })
        .parse(input),
  )
  .handler(async ({ data, context }) => {
    const rt = await import("./heartcare-runtime.server");
    const { data: consultation } = await context.supabase
      .from("consultations")
      .select("id, patient_id, payment_order_id, payment_status")
      .eq("id", data.consultationId)
      .maybeSingle();

    if (!consultation || consultation.patient_id !== context.userId) {
      return { ok: false as const, error: "Appointment not found." };
    }
    if (consultation.payment_status === "success") {
      return { ok: true as const };
    }
    if (data.cancelled) {
      await context.supabase
        .from("consultations")
        .update({ payment_status: "cancelled", status: "cancelled" })
        .eq("id", consultation.id);
      return { ok: false as const, error: "Payment cancelled." };
    }
    if (!data.paymentId || !data.signature || !consultation.payment_order_id) {
      return { ok: false as const, error: "Payment could not be verified." };
    }

    const valid = await rt.verifyRazorpaySignature({
      orderId: consultation.payment_order_id,
      paymentId: data.paymentId,
      signature: data.signature,
    });
    if (!valid) {
      await context.supabase
        .from("consultations")
        .update({ payment_status: "failed", status: "failed" })
        .eq("id", consultation.id);
      return { ok: false as const, error: "Payment verification failed. Please try again." };
    }

    const { error } = await context.supabase
      .from("consultations")
      .update({
        payment_id: data.paymentId,
        payment_ref: data.paymentId,
        payment_status: "success",
        payment_verified_at: new Date().toISOString(),
        status: "confirmed",
      })
      .eq("id", consultation.id);
    if (error) {
      console.error("appointment payment update failed", error);
      return { ok: false as const, error: "Payment was received but could not be confirmed. Please contact support." };
    }

    return { ok: true as const };
  });

export const startConsultationCall = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { sessionId: string }) => z.object({ sessionId: Uuid }).parse(input))
  .handler(async ({ data, context }) => {
    const rt = await import("./heartcare-runtime.server");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { data: session } = await supabaseAdmin
      .from("consultation_sessions")
      .select("id, patient_id, doctor_id, mode, duration_minutes, payment_status, status, call_id")
      .eq("id", data.sessionId)
      .maybeSingle();
    if (!session || session.patient_id !== context.userId) {
      return { ok: false as const, error: "Consultation not found." };
    }
    if (session.payment_status !== "paid") {
      return { ok: false as const, error: "This consultation has not been paid for." };
    }
    if (session.call_id || session.status === "active") {
      return { ok: true as const, sessionId: session.id };
    }

    const { data: profile } = await supabaseAdmin
      .from("profiles")
      .select("phone, phone_verified")
      .eq("id", context.userId)
      .maybeSingle();
    if (!profile?.phone_verified || !profile.phone) {
      return { ok: false as const, error: "Your phone number is not verified." };
    }

    const now = Date.now();
    const expiresAt = new Date(now + session.duration_minutes * 60_000).toISOString();

    if (session.mode === "test") {
      await supabaseAdmin
        .from("consultation_sessions")
        .update({
          call_id: `test_call_${crypto.randomUUID().slice(0, 12)}`,
          call_status: "initiated",
          status: "active",
          started_at: new Date(now).toISOString(),
          expires_at: expiresAt,
        })
        .eq("id", session.id);
      return { ok: true as const, sessionId: session.id };
    }

    if (!rt.readExotelConfig()) {
      await supabaseAdmin
        .from("consultation_sessions")
        .update({ status: "failed", call_status: "failed", failure_reason: "telephony_not_configured" })
        .eq("id", session.id);
      return { ok: false as const, error: "Real calling is not configured yet. Please configure the telephony service." };
    }

    const { data: contact } = await privateSchema(supabaseAdmin)
      .from("doctor_contacts")
      .select("phone_e164, verified")
      .eq("doctor_id", session.doctor_id)
      .maybeSingle();
    if (!contact?.verified || !contact.phone_e164) {
      await supabaseAdmin
        .from("consultation_sessions")
        .update({ status: "failed", call_status: "failed", failure_reason: "doctor_phone_unverified" })
        .eq("id", session.id);
      return {
        ok: false as const,
        error: "This doctor's phone number is not verified yet, so the call cannot be placed. Your payment is recorded and refundable.",
      };
    }

    const origin = rt.publicOrigin(new URL(getRequest().url).origin);
    const callbackUrl = `${origin}/api/public/telephony/callback?token=${encodeURIComponent(rt.callbackSecret())}&session=${session.id}`;

    try {
      const call = await rt.exotelConnectCall({
        fromPhone: profile.phone,
        toPhone: contact.phone_e164,
        timeLimitSeconds: session.duration_minutes * 60,
        statusCallbackUrl: callbackUrl,
      });
      await supabaseAdmin
        .from("consultation_sessions")
        .update({
          call_id: call.callId,
          call_status: rt.normaliseCallStatus(call.status),
          status: "active",
          started_at: new Date(now).toISOString(),
          expires_at: expiresAt,
        })
        .eq("id", session.id);
      return { ok: true as const, sessionId: session.id };
    } catch (err) {
      console.error("call start failed", err);
      await supabaseAdmin
        .from("consultation_sessions")
        .update({ status: "failed", call_status: "failed", failure_reason: "telephony_error" })
        .eq("id", session.id);
      return { ok: false as const, error: "The calling service could not place this call. Please try again." };
    }
  });

/** Server is the source of truth for remaining time and terminal state. */
export const getConsultationSession = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { sessionId: string }) => z.object({ sessionId: Uuid }).parse(input))
  .handler(async ({ data, context }): Promise<{ ok: false; error: string } | { ok: true; session: ConsultationView }> => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: row } = await supabaseAdmin
      .from("consultation_sessions")
      .select("*")
      .eq("id", data.sessionId)
      .maybeSingle();
    if (!row || row.patient_id !== context.userId) return { ok: false, error: "Consultation not found." };

    let status = row.status;
    let callStatus = row.call_status;
    let endedAt = row.ended_at as string | null;
    const expiry = row.expires_at ? new Date(row.expires_at).getTime() : null;
    const now = Date.now();

    // TEST MODE simulates the provider lifecycle from elapsed time.
    if (row.mode === "test" && row.started_at && status === "active") {
      const elapsed = (now - new Date(row.started_at).getTime()) / 1000;
      callStatus = elapsed < 4 ? "initiated" : elapsed < 9 ? "ringing" : "connected";
    }

    if (expiry && now >= expiry && status === "active") {
      status = "completed";
      callStatus = callStatus === "connected" || callStatus === "answered" ? "completed" : callStatus;
      endedAt = new Date(expiry).toISOString();
      await supabaseAdmin
        .from("consultation_sessions")
        .update({
          status,
          call_status: callStatus,
          ended_at: endedAt,
          call_duration_seconds: row.duration_minutes * 60,
        })
        .eq("id", row.id);
    } else if (row.mode === "test" && callStatus !== row.call_status) {
      await supabaseAdmin.from("consultation_sessions").update({ call_status: callStatus }).eq("id", row.id);
    }

    return {
      ok: true,
      session: {
        id: row.id,
        doctorName: row.doctor_name,
        durationMinutes: row.duration_minutes,
        amountInr: row.amount_inr,
        mode: row.mode as "test" | "real",
        paymentStatus: row.payment_status,
        callStatus,
        status,
        failureReason: row.failure_reason,
        remainingSeconds: expiry ? Math.max(0, Math.round((expiry - now) / 1000)) : row.duration_minutes * 60,
        startedAt: row.started_at,
        endedAt,
        createdAt: row.created_at,
      },
    };
  });

export const listConsultationSessions = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<ConsultationView[]> => {
    const { data } = await context.supabase
      .from("consultation_sessions")
      .select("*")
      .eq("patient_id", context.userId)
      .order("created_at", { ascending: false })
      .limit(50);
    return (data ?? []).map((row) => ({
      id: row.id,
      doctorName: row.doctor_name,
      durationMinutes: row.duration_minutes,
      amountInr: row.amount_inr,
      mode: row.mode as "test" | "real",
      paymentStatus: row.payment_status,
      callStatus: row.call_status,
      status: row.status,
      failureReason: row.failure_reason,
      remainingSeconds: 0,
      startedAt: row.started_at,
      endedAt: row.ended_at,
      createdAt: row.created_at,
    }));
  });

/**
 * Doctor-initiated call back to a patient. Same masked bridge, no payment —
 * used from the doctor dashboard's high-risk priority queue.
 */
export const startDoctorCallback = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { patientId: string; doctorSlug: string }) =>
    z.object({ patientId: Uuid, doctorSlug: z.string().trim().min(2).max(60) }).parse(input),
  )
  .handler(async ({ data, context }) => {
    const rt = await import("./heartcare-runtime.server");
    const { data: roles } = await context.supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", context.userId);
    const allowed = (roles ?? []).some((r) => r.role === "doctor" || r.role === "admin");
    if (!allowed) return { ok: false as const, error: "Not allowed." };

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: patient } = await supabaseAdmin
      .from("profiles")
      .select("phone, phone_verified")
      .eq("id", data.patientId)
      .maybeSingle();
    if (!patient?.phone_verified || !patient.phone) {
      return { ok: false as const, error: "This patient has not verified a phone number yet." };
    }

    const { data: doctor } = await supabaseAdmin
      .from("doctors")
      .select("id")
      .eq("slug", data.doctorSlug)
      .maybeSingle();
    if (!doctor) return { ok: false as const, error: "Doctor profile not found." };

    if (rt.resolveMode() === "test") {
      return { ok: true as const, mode: "test" as const, message: "Test mode: a real call was not placed." };
    }

    const { data: contact } = await privateSchema(supabaseAdmin)
      .from("doctor_contacts")
      .select("phone_e164, verified")
      .eq("doctor_id", doctor.id)
      .maybeSingle();
    if (!contact?.verified) return { ok: false as const, error: "Your clinician phone number is not verified." };

    try {
      const origin = rt.publicOrigin(new URL(getRequest().url).origin);
      await rt.exotelConnectCall({
        fromPhone: contact.phone_e164,
        toPhone: patient.phone,
        timeLimitSeconds: 15 * 60,
        statusCallbackUrl: `${origin}/api/public/telephony/callback?token=${encodeURIComponent(rt.callbackSecret())}`,
      });
      return { ok: true as const, mode: "real" as const, message: "Your phone is ringing — answer to connect." };
    } catch (err) {
      console.error("doctor callback failed", err);
      return { ok: false as const, error: "The calling service could not place this call." };
    }
  });
