import { useEffect, useRef, useState } from "react";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import { HeartPulse, MessageCircle, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Conversation, ConversationContent, ConversationScrollButton } from "@/components/ai-elements/conversation";
import { Message, MessageContent, MessageResponse } from "@/components/ai-elements/message";
import { PromptInput, PromptInputTextarea, PromptInputFooter, PromptInputSubmit } from "@/components/ai-elements/prompt-input";
import { Shimmer } from "@/components/ai-elements/shimmer";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";

const SUGGESTIONS = [
  "What do my risk factors mean?",
  "How can I lower my blood pressure?",
  "Heart-healthy diet tips",
];

export function HeartChatbot() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [riskContext, setRiskContext] = useState<string | undefined>();
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (!user) return;
    supabase.from("predictions")
      .select("risk_level, risk_score, age, trestbps, chol")
      .eq("user_id", user.id).order("created_at", { ascending: false }).limit(1)
      .then(({ data }) => {
        const p = data?.[0];
        if (p) {
          setRiskContext(
            `risk ${p.risk_level} (${Math.round(Number(p.risk_score) * 100)}%), age ${p.age}, BP ${p.trestbps}, cholesterol ${p.chol}`,
          );
        }
      });
  }, [user]);

  const { messages, sendMessage, status } = useChat({
    id: "heartcare-assistant",
    transport: new DefaultChatTransport({
      api: "/api/chat",
      body: () => ({ riskContext }),
    }),
    onError: (e) => toast.error(e.message || "The assistant is unavailable right now."),
  });

  const busy = status === "submitted" || status === "streaming";

  useEffect(() => {
    if (open && !busy) textareaRef.current?.focus();
  }, [open, busy, messages.length]);

  const send = (text: string) => {
    const value = text.trim();
    if (!value || busy) return;
    setInput("");
    void sendMessage({ text: value });
  };

  return (
    <>
      {!open && (
        <Button
          onClick={() => setOpen(true)}
          className="fixed bottom-5 right-5 z-50 h-14 w-14 rounded-full shadow-lg"
          aria-label="Open the HeartCare assistant"
        >
          <MessageCircle className="h-6 w-6" />
        </Button>
      )}

      {open && (
        <div className="fixed bottom-5 right-5 z-50 flex h-[min(600px,80vh)] w-[min(400px,calc(100vw-2.5rem))] flex-col overflow-hidden rounded-xl border border-border bg-background shadow-2xl">
          <div className="flex items-center gap-2 border-b border-border bg-secondary/40 px-4 py-3">
            <HeartPulse className="h-5 w-5 text-primary heartbeat" />
            <div className="flex-1">
              <div className="text-sm font-semibold">CardioAssist</div>
              <div className="text-[11px] text-muted-foreground">Heart-health guidance · not a diagnosis</div>
            </div>
            <Button variant="ghost" size="icon-sm" onClick={() => setOpen(false)} aria-label="Close assistant">
              <X className="h-4 w-4" />
            </Button>
          </div>

          <Conversation className="flex-1">
            <ConversationContent className="gap-4">
              {messages.length === 0 && (
                <div className="space-y-3 py-6 text-center">
                  <HeartPulse className="mx-auto h-8 w-8 text-primary" />
                  <p className="text-sm text-muted-foreground">
                    Ask me about your heart risk, lifestyle changes or how HeartCare works.
                  </p>
                  <div className="flex flex-col gap-2">
                    {SUGGESTIONS.map((s) => (
                      <Button key={s} variant="outline" size="sm" onClick={() => send(s)}>{s}</Button>
                    ))}
                  </div>
                </div>
              )}
              {messages.map((m) => (
                <Message key={m.id} from={m.role === "user" ? "user" : "assistant"}>
                  <MessageContent>
                    <MessageResponse>
                      {m.parts.map((p) => (p.type === "text" ? p.text : "")).join("")}
                    </MessageResponse>
                  </MessageContent>
                </Message>
              ))}
              {status === "submitted" && <Shimmer className="text-sm">Thinking…</Shimmer>}
            </ConversationContent>
            <ConversationScrollButton />
          </Conversation>

          <div className="border-t border-border p-3">
            <PromptInput
              onSubmit={(_, e) => {
                e.preventDefault();
                send(input);
              }}
            >
              <PromptInputTextarea
                ref={textareaRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about heart health…"
              />
              <PromptInputFooter className="justify-end">
                <PromptInputSubmit status={status} disabled={!input.trim() || busy} />
              </PromptInputFooter>
            </PromptInput>
          </div>
        </div>
      )}
    </>
  );
}
