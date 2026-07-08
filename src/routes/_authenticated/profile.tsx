import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Loader2, Save, User as UserIcon } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/profile")({
  head: () => ({ meta: [{ title: "Profile — HeartCare" }] }),
  component: ProfilePage,
});

interface Profile {
  full_name: string; email: string | null; phone: string | null; dob: string | null;
  gender: string | null; blood_group: string | null; address: string | null;
  emergency_contact: string | null; medical_history: string | null;
}

const empty: Profile = {
  full_name: "", email: "", phone: "", dob: "", gender: "", blood_group: "",
  address: "", emergency_contact: "", medical_history: "",
};

function ProfilePage() {
  const { user, role } = useAuth();
  const [values, setValues] = useState<Profile>(empty);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!user) return;
    supabase.from("profiles").select("*").eq("id", user.id).maybeSingle()
      .then(({ data }) => {
        if (data) setValues({
          full_name: data.full_name ?? "", email: data.email, phone: data.phone,
          dob: data.dob, gender: data.gender, blood_group: data.blood_group,
          address: data.address, emergency_contact: data.emergency_contact,
          medical_history: data.medical_history,
        });
        setLoading(false);
      });
  }, [user]);

  const set = <K extends keyof Profile>(k: K, v: Profile[K]) => setValues((s) => ({ ...s, [k]: v }));

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setBusy(true);
    const { error } = await supabase.from("profiles").update({
      full_name: values.full_name, phone: values.phone, dob: values.dob || null,
      gender: values.gender, blood_group: values.blood_group, address: values.address,
      emergency_contact: values.emergency_contact, medical_history: values.medical_history,
    }).eq("id", user.id);
    setBusy(false);
    if (error) return toast.error(error.message);
    toast.success("Profile updated");
  };

  if (loading) return <div className="mx-auto max-w-3xl"><Loader2 className="mx-auto mt-20 h-6 w-6 animate-spin text-muted-foreground" /></div>;

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div>
        <div className="text-xs font-medium uppercase tracking-wider text-primary">Account</div>
        <h1 className="mt-1 text-3xl font-bold">Your profile</h1>
      </div>

      <Card className="p-6 shadow-card">
        <div className="flex items-center gap-4">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-gradient-primary text-primary-foreground shadow-glow">
            <UserIcon className="h-7 w-7" />
          </div>
          <div>
            <div className="font-semibold">{values.full_name || user?.email}</div>
            <div className="text-sm text-muted-foreground">{user?.email}</div>
            <div className="mt-1 inline-flex rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium capitalize text-primary">{role}</div>
          </div>
        </div>
      </Card>

      <Card className="p-6 shadow-card">
        <form onSubmit={save} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div><Label>Full name</Label>
              <Input value={values.full_name} onChange={(e) => set("full_name", e.target.value)} required /></div>
            <div><Label>Phone</Label>
              <Input value={values.phone ?? ""} onChange={(e) => set("phone", e.target.value)} /></div>
            <div><Label>Date of birth</Label>
              <Input type="date" value={values.dob ?? ""} onChange={(e) => set("dob", e.target.value)} /></div>
            <div>
              <Label>Gender</Label>
              <Select value={values.gender ?? ""} onValueChange={(v) => set("gender", v)}>
                <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="male">Male</SelectItem>
                  <SelectItem value="female">Female</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Blood group</Label>
              <Select value={values.blood_group ?? ""} onValueChange={(v) => set("blood_group", v)}>
                <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                <SelectContent>
                  {["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"].map((b) =>
                    <SelectItem key={b} value={b}>{b}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div><Label>Emergency contact</Label>
              <Input value={values.emergency_contact ?? ""} onChange={(e) => set("emergency_contact", e.target.value)} /></div>
          </div>
          <div><Label>Address</Label>
            <Input value={values.address ?? ""} onChange={(e) => set("address", e.target.value)} /></div>
          <div><Label>Medical history</Label>
            <Textarea rows={4} value={values.medical_history ?? ""} onChange={(e) => set("medical_history", e.target.value)} /></div>

          <div className="flex justify-end border-t pt-4">
            <Button type="submit" disabled={busy} className="bg-gradient-primary">
              {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
              Save changes
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
