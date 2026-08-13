CREATE TABLE IF NOT EXISTS public.consultations (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  patient_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  patient_name TEXT,
  patient_phone TEXT,
  doctor_slug TEXT NOT NULL,
  doctor_name TEXT NOT NULL,
  doctor_phone TEXT,
  amount_inr INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'pending',
  payment_ref TEXT,
  payment_method TEXT NOT NULL DEFAULT 'upi',
  risk_level TEXT,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE ON public.consultations TO authenticated;
GRANT ALL ON public.consultations TO service_role;

ALTER TABLE public.consultations ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Patients view own consultations" ON public.consultations;
CREATE POLICY "Patients view own consultations"
  ON public.consultations FOR SELECT TO authenticated
  USING (auth.uid() = patient_id OR private.has_role(auth.uid(), 'doctor') OR private.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "Patients create own consultations" ON public.consultations;
CREATE POLICY "Patients create own consultations"
  ON public.consultations FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = patient_id);

DROP POLICY IF EXISTS "Patients update own consultations" ON public.consultations;
CREATE POLICY "Patients update own consultations"
  ON public.consultations FOR UPDATE TO authenticated
  USING (auth.uid() = patient_id)
  WITH CHECK (auth.uid() = patient_id);

DROP POLICY IF EXISTS "Clinicians update consultations" ON public.consultations;
CREATE POLICY "Clinicians update consultations"
  ON public.consultations FOR UPDATE TO authenticated
  USING (private.has_role(auth.uid(), 'doctor') OR private.has_role(auth.uid(), 'admin'))
  WITH CHECK (private.has_role(auth.uid(), 'doctor') OR private.has_role(auth.uid(), 'admin'));

CREATE OR REPLACE FUNCTION public.set_consultations_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS update_consultations_updated_at ON public.consultations;
CREATE TRIGGER update_consultations_updated_at
  BEFORE UPDATE ON public.consultations
  FOR EACH ROW EXECUTE FUNCTION public.set_consultations_updated_at();