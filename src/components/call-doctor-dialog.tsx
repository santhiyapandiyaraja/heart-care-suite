import { useState } from "react";
import { PhoneCall, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";

export function CallDoctorDialog({
  slug,
  doctorName,
  trigger,
}: {
  slug: string;
  doctorName: string;
  trigger?: React.ReactNode;
}) {
  const [busy, setBusy] = useState(false);
  const callDoctor = async () => {
    if (busy) return;
    setBusy(true);
    const { data, error } = await supabase
      .from("doctors")
      .select("phone_e164")
      .eq("slug", slug)
      .maybeSingle();
    setBusy(false);
    if (error) {
      toast.error("Doctor phone number is not available.");
      return;
    }
    const phone = data?.phone_e164?.trim();
    if (!phone || !/^\+[1-9]\d{7,14}$/.test(phone)) {
      toast.error("Doctor phone number is not available.");
      return;
    }
    window.location.href = `tel:${phone}`;
  };

  return (
    <Button
      size="sm"
      variant="outline"
      className="gap-1.5"
      onClick={callDoctor}
      disabled={busy}
      aria-label={`Call ${doctorName}`}
    >
      {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <PhoneCall className="h-4 w-4" />}
      Call doctor
    </Button>
  );
}
