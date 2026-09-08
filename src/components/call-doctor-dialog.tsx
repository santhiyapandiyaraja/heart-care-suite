import { useCallback, useEffect, useRef, useState } from "react";
import {
  PhoneCall, ShieldCheck, Loader2, Clock, CheckCircle2, XCircle, PhoneIncoming, Lock,
} from "lucide-react";
import { toast } from "sonner";
import { useServerFn } from "@tanstack/react-start";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import {
  confirmPhoneVerification, createConsultationOrder, getConsultationContext,
  getConsultationSession, requestPhoneVerification, startConsultationCall,
  verifyConsultationPayment, type ConsultationView,
} from "@/lib/consultations.functions";

type Step = "verify-phone" | "choose" | "paying" | "calling";

interface DoctorRow {
  id: string;
  name: string;
  fee_call_15_inr: number;
  fee_call_30_inr: number;
  phone_verified: boolean;
}

interface RazorpayOptions {
  key: string;
  amount: number;
  currency: string;
  name: string;
  description: string;
  order_id: string;
  handler: (r: { razorpay_payment_id: string; razorpay_signature: string }) => void;
  modal?: { ondismiss?: () => void };
  theme?: { color?: string };
}
type RazorpayCtor = new (options: RazorpayOptions) => { open: () => void };

function loadRazorpay(): Promise<RazorpayCtor | null> {
  return new Promise((resolve) => {
    const w = window as unknown as { Razorpay?: RazorpayCtor };
    if (w.Razorpay) return resolve(w.Razorpay);
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve(w.Razorpay ?? null);
    script.onerror = () => resolve(null);
    document.body.appendChild(script);
  });
}

const CALL_LABELS: Record<string, string> = {
  pending: "Preparing the secure line…",
  initiated: "Connecting the secure line…",
  ringing: "Your phone is ringing — please answer",
  answered: "Connecting you to the doctor…",
  connected: "Connected — you're speaking with the doctor",
  completed: "Call completed",
  failed: "The call could not be completed",
  busy: "The doctor's line was busy",
  "no-answer": "No answer",
};

function mmss(seconds: number) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

export function CallDoctorDialog({
  slug,
  doctorName,
  trigger,
}: {
  slug: string;
  doctorName: string;
  trigger?: React.ReactNode;
}) {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<Step>("choose");
  const [busy, setBusy] = useState(false);
  const [mode, setMode] = useState<"test" | "real">("test");
  const [maskedPhone, setMaskedPhone] = useState<string | null>(null);
  const [doctor, setDoctor] = useState<DoctorRow | null>(null);
  const [minutes, setMinutes] = useState<15 | 30>(15);
  const [session, setSession] = useState<ConsultationView | null>(null);

  // phone verification state
  const [phoneInput, setPhoneInput] = useState("");
  const [codeSent, setCodeSent] = useState(false);
  const [code, setCode] = useState("");
  const [testCode, setTestCode] = useState<string | null>(null);
  const [resendIn, setResendIn] = useState(0);

  const getContext = useServerFn(getConsultationContext);
  const requestOtp = useServerFn(requestPhoneVerification);
  const confirmOtp = useServerFn(confirmPhoneVerification);
  const createOrder = useServerFn(createConsultationOrder);
  const verifyPayment = useServerFn(verifyConsultationPayment);
  const startCall = useServerFn(startConsultationCall);
  const readSession = useServerFn(getConsultationSession);

  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const stopPolling = useCallback(() => {
    if (pollRef.current) clearInterval(pollRef.current);
    pollRef.current = null;
  }, []);

  useEffect(() => stopPolling, [stopPolling]);

  useEffect(() => {
    if (resendIn <= 0) return;
    const timer = window.setInterval(() => setResendIn((value) => Math.max(0, value - 1)), 1000);
    return () => window.clearInterval(timer);
  }, [resendIn]);

  useEffect(() => {
    if (!open || !user) return;
    let cancelled = false;
    (async () => {
      const [ctx, doc] = await Promise.all([
        getContext({ data: undefined }),
        supabase
          .from("doctors")
          .select("id, name, fee_call_15_inr, fee_call_30_inr, phone_verified")
          .eq("slug", slug)
          .maybeSingle(),
      ]);
      if (cancelled) return;
      setMode(ctx.mode);
      setMaskedPhone(ctx.phone);
      setDoctor((doc.data as DoctorRow | null) ?? null);
      setStep(ctx.phoneVerified ? "choose" : "verify-phone");
    })();
    return () => {
      cancelled = true;
    };
  }, [open, user, slug, getContext]);

  const price = doctor ? (minutes === 15 ? doctor.fee_call_15_inr : doctor.fee_call_30_inr) : null;

  const sendOtp = async () => {
    if (resendIn > 0) return;
    setBusy(true);
    try {
      const res = await requestOtp({ data: { phone: phoneInput } });
      if (!res.ok) return toast.error(res.error);
      setCodeSent(true);
      setResendIn(30);
      setTestCode(res.testCode);
      setMaskedPhone(res.phone);
      toast.success(res.testCode ? "Test mode: use the code shown below." : "Verification code sent by SMS.");
    } catch {
      toast.error("Verification service is temporarily unavailable. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const submitOtp = async () => {
    setBusy(true);
    try {
      const res = await confirmOtp({ data: { code } });
      if (!res.ok) return toast.error(res.error);
      setMaskedPhone(res.phone);
      setStep("choose");
      toast.success("Phone number verified.");
    } catch {
      toast.error("Verification service is temporarily unavailable. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const beginPolling = useCallback(
    (sessionId: string) => {
      stopPolling();
      const tick = async () => {
        const res = await readSession({ data: { sessionId } });
        if (!res.ok) return;
        setSession(res.session);
        if (["completed", "failed", "expired", "cancelled"].includes(res.session.status)) stopPolling();
      };
      void tick();
      pollRef.current = setInterval(tick, 3000);
    },
    [readSession, stopPolling],
  );

  const launch = async () => {
    if (!doctor) return;
    setBusy(true);
    const order = await createOrder({ data: { doctorId: doctor.id, durationMinutes: minutes } });
    if (!order.ok) {
      setBusy(false);
      return toast.error(order.error);
    }
    setStep("paying");

    const finish = async (paymentId?: string, signature?: string, cancelled?: boolean) => {
      const verified = await verifyPayment({
        data: { sessionId: order.sessionId, ...(paymentId ? { paymentId } : {}), ...(signature ? { signature } : {}), ...(cancelled ? { cancelled } : {}) },
      });
      if (!verified.ok) {
        setBusy(false);
        setStep("choose");
        return toast.error(verified.error);
      }
      const started = await startCall({ data: { sessionId: order.sessionId } });
      setBusy(false);
      if (!started.ok) {
        setStep("choose");
        return toast.error(started.error);
      }
      setStep("calling");
      beginPolling(order.sessionId);
    };

    if (order.mode === "real" && order.checkoutKeyId) {
      const Razorpay = await loadRazorpay();
      if (!Razorpay) {
        setBusy(false);
        setStep("choose");
        return toast.error("Could not load the payment window. Check your connection.");
      }
      new Razorpay({
        key: order.checkoutKeyId,
        amount: order.amountInr * 100,
        currency: "INR",
        name: "HeartCare",
        description: `${minutes}-minute call with ${order.doctorName}`,
        order_id: order.orderId,
        handler: (r) => void finish(r.razorpay_payment_id, r.razorpay_signature),
        modal: { ondismiss: () => void finish(undefined, undefined, true) },
        theme: { color: "#1e6fd9" },
      }).open();
      return;
    }

    toast.info("Test mode — payment is simulated, no money is charged.");
    await finish();
  };

  const reset = () => {
    stopPolling();
    setSession(null);
    setStep("choose");
    setBusy(false);
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) reset();
      }}
    >
      <DialogTrigger asChild>
        {trigger ?? (
          <Button size="sm" variant="outline" className="gap-1.5">
            <PhoneCall className="h-4 w-4" /> Call doctor
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <PhoneCall className="h-4 w-4 text-primary" /> Talk to {doctorName}
          </DialogTitle>
          <DialogDescription>
            A real phone call, connected through a secure line. Neither you nor the doctor ever sees
            the other's number.
          </DialogDescription>
        </DialogHeader>

        {mode === "test" && (
          <Badge variant="outline" className="w-fit gap-1.5 border-warning/40 text-warning">
            <Lock className="h-3 w-3" /> Test mode — no payment is taken and no real call is placed
          </Badge>
        )}

        {!user && (
          <p className="rounded-lg border border-border bg-secondary/40 p-4 text-sm">
            Please sign in to book a phone consultation.
          </p>
        )}

        {user && step === "verify-phone" && (
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">
              We call the number you verify here — it is stored privately and never shown to the doctor.
            </p>
            <div className="grid gap-1.5">
              <Label htmlFor="cd-phone">Your mobile number</Label>
              <Input
                id="cd-phone"
                value={phoneInput}
                onChange={(e) => setPhoneInput(e.target.value)}
                placeholder="+91 98765 43210"
                inputMode="tel"
              />
            </div>
            {!codeSent ? (
              <Button onClick={sendOtp} disabled={busy || phoneInput.trim().length < 6} className="w-full gap-1.5">
                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />}
                Send verification code
              </Button>
            ) : (
              <div className="space-y-3">
                {testCode && (
                  <p className="rounded-md bg-secondary/60 p-2 text-center text-xs">
                    Test mode code: <span className="font-mono font-semibold">{testCode}</span>
                  </p>
                )}
                <div className="grid gap-1.5">
                  <Label htmlFor="cd-code">6-digit code sent to {maskedPhone}</Label>
                  <Input
                    id="cd-code"
                    value={code}
                    onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                    inputMode="numeric"
                    placeholder="123456"
                  />
                </div>
                <Button onClick={submitOtp} disabled={busy || code.length !== 6} className="w-full gap-1.5">
                  {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
                  Verify number
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  onClick={sendOtp}
                  disabled={busy || resendIn > 0}
                  className="w-full text-xs"
                >
                  {resendIn > 0 ? `Resend code in ${resendIn}s` : "Resend verification code"}
                </Button>
              </div>
            )}
          </div>
        )}

        {user && (step === "choose" || step === "paying") && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-2">
              {([15, 30] as const).map((m) => {
                const value = doctor ? (m === 15 ? doctor.fee_call_15_inr : doctor.fee_call_30_inr) : null;
                return (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMinutes(m)}
                    className={`rounded-lg border p-4 text-left transition-colors ${
                      minutes === m ? "border-primary bg-primary/5" : "border-border hover:bg-secondary/50"
                    }`}
                  >
                    <div className="flex items-center gap-1.5 text-sm font-semibold">
                      <Clock className="h-3.5 w-3.5" /> {m} minutes
                    </div>
                    <div className="mt-1 text-xl font-bold">{value === null ? "…" : `₹${value}`}</div>
                  </button>
                );
              })}
            </div>

            {doctor && !doctor.phone_verified && mode === "real" && (
              <p className="rounded-md border border-warning/40 bg-warning/5 p-3 text-xs text-warning">
                This clinician's number is awaiting verification, so calls cannot be placed yet.
              </p>
            )}

            <div className="rounded-lg border border-border bg-secondary/40 p-3 text-xs text-muted-foreground">
              Pay first, then your phone rings. If the call cannot be connected, the consultation is
              marked failed and the payment is refundable.
            </div>

            <Button onClick={launch} disabled={busy || !doctor} className="w-full gap-1.5">
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <PhoneCall className="h-4 w-4" />}
              {price === null ? "Loading…" : `Pay ₹${price} & call now`}
            </Button>
            <p className="text-center text-[11px] text-muted-foreground">
              Verified number: {maskedPhone ?? "—"}
            </p>
          </div>
        )}

        {user && step === "calling" && (
          <div className="space-y-4 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-primary/10">
              {session && ["completed"].includes(session.status) ? (
                <CheckCircle2 className="h-7 w-7 text-success" />
              ) : session && ["failed", "expired", "cancelled"].includes(session.status) ? (
                <XCircle className="h-7 w-7 text-medical" />
              ) : (
                <PhoneIncoming className="h-7 w-7 animate-pulse text-primary" />
              )}
            </div>
            <div className="text-sm font-semibold">
              {CALL_LABELS[session?.callStatus ?? "pending"] ?? "Connecting…"}
            </div>
            {session && session.status === "active" && (
              <div className="text-3xl font-bold tabular-nums">{mmss(session.remainingSeconds)}</div>
            )}
            {session && session.status === "completed" && (
              <p className="text-sm text-muted-foreground">
                Your {session.durationMinutes}-minute consultation with {session.doctorName} has ended.
              </p>
            )}
            {session?.failureReason && (
              <p className="text-xs text-medical">Reason: {session.failureReason.replace(/_/g, " ")}</p>
            )}
            <Button variant="outline" className="w-full" onClick={() => setOpen(false)}>
              Close
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
