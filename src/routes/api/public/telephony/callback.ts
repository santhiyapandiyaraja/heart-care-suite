import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

/**
 * Telephony status webhook (Exotel).
 *
 * Public prefix, so it authenticates itself: the provider must present the
 * shared secret configured in TELEPHONY_CALLBACK_SECRET. No PII is returned.
 */

const Payload = z.object({
  CallSid: z.string().trim().min(3).max(120).optional(),
  Status: z.string().trim().max(40).optional(),
  CallStatus: z.string().trim().max(40).optional(),
  DialCallStatus: z.string().trim().max(40).optional(),
  ConversationDuration: z.union([z.string(), z.number()]).optional(),
  DialCallDuration: z.union([z.string(), z.number()]).optional(),
});

async function readPayload(request: Request): Promise<Record<string, unknown>> {
  const type = request.headers.get("content-type") ?? "";
  if (type.includes("application/json")) return (await request.json()) as Record<string, unknown>;
  const form = await request.formData();
  return Object.fromEntries([...form.entries()].map(([k, v]) => [k, String(v)]));
}

export const Route = createFileRoute("/api/public/telephony/callback")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const rt = await import("@/lib/heartcare-runtime.server");
        const secret = rt.callbackSecret();
        const url = new URL(request.url);
        const token = url.searchParams.get("token") ?? request.headers.get("x-callback-token") ?? "";
        if (!secret || token.length !== secret.length || token !== secret) {
          return new Response("Unauthorized", { status: 401 });
        }

        let parsed: z.infer<typeof Payload>;
        try {
          parsed = Payload.parse(await readPayload(request));
        } catch {
          return new Response("Bad request", { status: 400 });
        }

        const callStatus = rt.normaliseCallStatus(
          parsed.Status ?? parsed.CallStatus ?? parsed.DialCallStatus,
        );
        const durationRaw = parsed.ConversationDuration ?? parsed.DialCallDuration;
        const duration = durationRaw === undefined ? null : Number(durationRaw);

        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const sessionId = url.searchParams.get("session");
        let query = supabaseAdmin.from("consultation_sessions").select("id, status").limit(1);
        query = sessionId ? query.eq("id", sessionId) : query.eq("call_id", parsed.CallSid ?? "__none__");
        const { data: rows } = await query;
        const session = rows?.[0];
        if (!session) return new Response("ok", { status: 200 });

        const terminal = ["completed", "failed", "busy", "no-answer"].includes(callStatus);
        await supabaseAdmin
          .from("consultation_sessions")
          .update({
            call_id: parsed.CallSid ?? undefined,
            call_status: callStatus,
            status: terminal ? (callStatus === "completed" ? "completed" : "failed") : "active",
            ...(terminal ? { ended_at: new Date().toISOString() } : {}),
            ...(duration !== null && Number.isFinite(duration)
              ? { call_duration_seconds: Math.max(0, Math.round(duration)) }
              : {}),
            ...(terminal && callStatus !== "completed" ? { failure_reason: `call_${callStatus}` } : {}),
          })
          .eq("id", session.id);

        return new Response("ok", { status: 200 });
      },
    },
  },
});
