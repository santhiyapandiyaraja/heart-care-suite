import { useEffect, useMemo, useState } from "react";
import { CreditCard, Phone, ShieldCheck, Copy, Check, Loader2 } from "lucide-react";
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
import { buildUpiLink, newPaymentRef, upiQrImage, type ClinicDoctor } from "@/lib/clinic-team";
import { createAppointmentOrder, verifyAppointmentPayment } from "@/lib/consultations.functions";
import { loadRazorpay } from "@/lib/razorpay";

export function ConsultationDialog({
  doctor,
  trigger,
}: {
  doctor: ClinicDoctor;
  trigger?: React.ReactNode;
}) {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [ref] = useState(() => newPaymentRef());
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState(false);
  const [risk, setRisk] = useState<string | null>(null);
  const [phone, setPhone] = useState("");
  const [name, setName] = useState("");
  const [doctorPhone, setDoctorPhone] = useState<string | null>(null);

  const createOrder = useServerFn(createAppointmentOrder);
  const verifyPayment = useServerFn(verifyAppointmentPayment);

  useEffect(() => {
    if (!open || !user) return;
    supabase.from("predictions").select("risk_level").eq("user_id", user.id)
      .order("created_at", { ascending: false }).limit(1)
      .then(({ data }) => setRisk(data?.[0]?.risk_level ?? null));
    supabase.from("profiles").select("full_name, phone").eq("id", user.id).maybeSingle()
      .then(({ data }) => {
        if (data?.phone) setPhone(data.phone);
        if (data?.full_name) setName(data.full_name);
      });
    supabase.from("doctors").select("phone_e164").eq("slug", doctor.slug).maybeSingle()
      .then(({ data }) => setDoctorPhone(data?.phone_e164 ?? null));
  }, [open, user]);

  const note = `HeartCare consult ${doctor.name}`;
  const upiAny = useMemo(
    () => buildUpiLink({ upiId: doctor.upiId, payeeName: doctor.name, amount: doctor.feeInr, note, ref }),
    [doctor, note, ref],
  );
  const upiGpay = useMemo(
    () => buildUpiLink({ upiId: doctor.upiId, payeeName: doctor.name, amount: doctor.feeInr, note, ref, app: "gpay" }),
    [doctor, note, ref],
  );

  const copyUpi = async () => {
    await navigator.clipboard.writeText(doctor.upiId);
    setCopied(true);
    toast.success("UPI ID copied");
    setTimeout(() => setCopied(false), 2000);
  };

  const startPayment = async () => {
    if (!user) {
      toast.error("Please sign in to book a consultation");
      return;
    }
    setSaving(true);
    try {
      const order = await createOrder({
        data: { doctorSlug: doctor.slug, patientName: name || user.email || undefined, patientPhone: phone || undefined },
      });
      if (!order.ok) {
        toast.error(order.error);
        return;
      }

      const Razorpay = await loadRazorpay();
      if (!Razorpay) {
        toast.error("Could not load the payment window. Check your connection.");
        return;
      }

      const finish = async (paymentId?: string, signature?: string, cancelled?: boolean) => {
        const verified = await verifyPayment({
          data: {
            consultationId: order.sessionId,
            ...(paymentId ? { paymentId } : {}),
            ...(signature ? { signature } : {}),
            ...(cancelled ? { cancelled } : {}),
          },
        });
        setSaving(false);
        if (!verified.ok) {
          toast.error(verified.error);
          return;
        }
        toast.success("Payment successful — appointment confirmed.");
        setOpen(false);
      };

      new Razorpay({
        key: order.checkoutKeyId,
        amount: order.amountInr * 100,
        currency: "INR",
        name: "HeartCare",
        description: `Consultation with ${order.doctorName}`,
        order_id: order.orderId,
        handler: (payment) => void finish(payment.razorpay_payment_id, payment.razorpay_signature),
        modal: { ondismiss: () => void finish(undefined, undefined, true) },
      }).open();
    } catch {
      toast.error("Payment could not be started. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger ?? (
          <Button size="sm" className="gap-1.5">
            <CreditCard className="h-4 w-4" /> Book & Pay
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Consultation with {doctor.name}</DialogTitle>
          <DialogDescription>
            {doctor.role} · {doctor.city} · Pay the consultation fee securely with Razorpay.
          </DialogDescription>
        </DialogHeader>

        <div className="flex items-center justify-between rounded-lg border border-border bg-secondary/40 p-4">
          <div>
            <div className="text-xs uppercase text-muted-foreground">Consultation fee</div>
            <div className="text-2xl font-bold">₹{doctor.feeInr}</div>
          </div>
          {risk && (
            <Badge variant="outline" className="capitalize">Your risk: {risk}</Badge>
          )}
        </div>

        <div className="flex flex-col items-center gap-3 rounded-lg border border-border p-4">
          <img
            src={upiQrImage(upiAny)}
            alt={`UPI payment QR code for ${doctor.name}`}
            width={200}
            height={200}
            loading="lazy"
            className="rounded-md bg-white p-2"
          />
          <div className="flex items-center gap-2 text-sm">
            <span className="font-medium">{doctor.upiId}</span>
            <Button variant="ghost" size="icon-sm" onClick={copyUpi} aria-label="Copy UPI ID">
              {copied ? <Check className="h-4 w-4 text-primary" /> : <Copy className="h-4 w-4" />}
            </Button>
          </div>
          <div className="grid w-full grid-cols-2 gap-2">
            <Button onClick={startPayment} disabled={saving} className="gap-1.5">
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <CreditCard className="h-4 w-4" />}
              Pay with GPay
            </Button>
            <Button onClick={startPayment} disabled={saving} variant="outline" className="gap-1.5">
              Other UPI app
            </Button>
          </div>
          <p className="text-center text-xs text-muted-foreground">
            QR payment remains available as a fallback. Online payment is verified through Razorpay.
          </p>
        </div>

        <div className="space-y-3">
          <div className="grid gap-1.5">
            <Label htmlFor="c-phone">Your phone (so the doctor can call you)</Label>
            <Input id="c-phone" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+91…" />
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <Button onClick={startPayment} disabled={saving} className="gap-1.5">
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />}
            Pay securely with Razorpay
          </Button>
          <div className="grid grid-cols-2 gap-2">
            <Button variant="outline" onClick={() => toast.info("Payment is required to confirm an appointment.")} disabled={saving}>Pay later</Button>
            <Button
              variant="outline"
              className="gap-1.5"
              onClick={() => {
                if (!doctorPhone) {
                  toast.error("Doctor phone number is not available.");
                  return;
                }
                window.location.href = `tel:${doctorPhone}`;
              }}
            >
              <Phone className="h-4 w-4" /> Call now
            </Button>
          </div>
        </div>
        <p className="text-center text-[11px] text-muted-foreground">
          Razorpay securely processes the payment. HeartCare never stores your card or bank details.
        </p>
      </DialogContent>
    </Dialog>
  );
}
