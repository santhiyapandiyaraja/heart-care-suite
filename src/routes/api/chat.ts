import { createFileRoute } from "@tanstack/react-router";
import { convertToModelMessages, streamText, type UIMessage } from "ai";
import { createLovableAiGatewayProvider } from "@/lib/ai-gateway.server";

const SYSTEM_PROMPT = `You are "CardioAssist", the heart-health assistant inside HeartCare, an AI cardiovascular risk-assessment platform.

Your job:
- Answer questions about heart health: risk factors, blood pressure, cholesterol, ECG basics, chest pain, diet, exercise, sleep, stress and medication adherence in plain language.
- Explain HeartCare features: the 13-parameter risk assessment, risk levels (low/medium/high), history, analytics, model comparison, prevention plan, doctor consultations (tap-to-call and UPI payment).
- If the user shares their latest risk result, tailor guidance to it.

Rules:
- Be concise (usually under 150 words), warm and clear. Use short markdown lists when helpful.
- You are NOT a doctor. Never diagnose, never prescribe drugs or doses. Recommend consulting a cardiologist for anything clinical.
- For emergency symptoms (crushing chest pain, breathlessness, fainting, arm/jaw pain, sweating), tell the user to call emergency services immediately (112 in India, 911 in the US) before anything else.
- Politely decline topics unrelated to heart health or this app.`;

type ChatRequestBody = { messages?: unknown; riskContext?: unknown };

export const Route = createFileRoute("/api/chat")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const body = (await request.json()) as ChatRequestBody;
        if (!Array.isArray(body.messages)) {
          return new Response("Messages are required", { status: 400 });
        }

        const key = process.env["LOVABLE_API_KEY"];
        if (!key) return new Response("AI is not configured", { status: 500 });

        const context =
          typeof body.riskContext === "string" && body.riskContext.length < 500
            ? `\n\nUser's latest HeartCare assessment: ${body.riskContext}`
            : "";

        const gateway = createLovableAiGatewayProvider(key);

        try {
          const result = streamText({
            model: gateway("google/gemini-3.6-flash"),
            system: SYSTEM_PROMPT + context,
            messages: await convertToModelMessages(body.messages as UIMessage[]),
          });

          return result.toUIMessageStreamResponse({
            originalMessages: body.messages as UIMessage[],
          });
        } catch (err) {
          const status = (err as { statusCode?: number })?.statusCode;
          if (status === 429) return new Response("Too many requests, please try again shortly.", { status: 429 });
          if (status === 402) return new Response("AI credits exhausted.", { status: 402 });
          console.error("[chat] gateway error", err);
          return new Response("Assistant is unavailable right now.", { status: 500 });
        }
      },
    },
  },
});
