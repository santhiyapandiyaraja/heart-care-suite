import { useEffect, useMemo, useState } from "react";
import { CreditCard, Phone, ShieldCheck, Copy, Check, Loader2 } from "lucide-react";
import { toast } from "sonner";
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
  const [txn, setTxn] = useState("");
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState(false);
  const [risk, setRisk] = useState<string | null>(null);
  const [phone, setPhone] = useState("");
  const [name, setName] = useState("");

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

  const record = async (status: "pending" | "paid") => {
    if (!user) {
      toast.error("Please sign in to book a consultation");
      return;
    }
    setSaving(true);
    const { error } = await supabase.from("consultations").insert({
      patient_id: user.id,
      patient_name: name || user.email || null,
      patient_phone: phone || null,
      doctor_slug: doctor.slug,
      doctor_name: doctor.name,
      doctor_phone: doctor.phone,
      amount_inr: doctor.feeInr,
      status,
      payment_ref: status === "paid" ? txn || ref : ref,
      payment_method: "upi",
      risk_level: risk,
    });
    setSaving(false);
    if (error) {
      toast.error("Could not save the booking. Please try again.");
      return;
    }
    toast.success(status === "paid" ? "Payment recorded — the doctor will call you shortly." : "Booking saved as pending payment.");
    setOpen(false);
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
            {doctor.role} · {doctor.city} · Pay the consultation fee securely over UPI.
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
            <Button asChild className="gap-1.5"><a href={upiGpay}>Pay with GPay</a></Button>
            <Button asChild variant="outline" className="gap-1.5"><a href={upiAny}>Other UPI app</a></Button>
          </div>
          <p className="text-center text-xs text-muted-foreground">
            Reference <span className="font-mono">{ref}</span>. On desktop, scan the QR with Google Pay on your phone.
          </p>
        </div>

        <div className="space-y-3">
          <div className="grid gap-1.5">
            <Label htmlFor="c-phone">Your phone (so the doctor can call you)</Label>
            <Input id="c-phone" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+91…" />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="c-txn">UPI transaction ID (after paying)</Label>
            <Input id="c-txn" value={txn} onChange={(e) => setTxn(e.target.value)} placeholder="e.g. 4321987654321" />
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <Button onClick={() => record("paid")} disabled={saving} className="gap-1.5">
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />}
            I've paid — confirm booking
          </Button>
          <div className="grid grid-cols-2 gap-2">
            <Button variant="outline" onClick={() => record("pending")} disabled={saving}>Pay later</Button>
            <Button asChild variant="outline" className="gap-1.5">
              <a href={`tel:${doctor.phone}`}><Phone className="h-4 w-4" /> Call now</a>
            </Button>
          </div>
        </div>
        <p className="text-center text-[11px] text-muted-foreground">
          Payments go directly to the clinician's UPI account. HeartCare never stores your card or bank details.
        </p>
      </DialogContent>
    </Dialog>
  );
}
