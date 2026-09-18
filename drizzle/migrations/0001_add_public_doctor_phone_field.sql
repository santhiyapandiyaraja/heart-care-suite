ALTER TABLE public.doctors
  ADD COLUMN IF NOT EXISTS phone_e164 text;

CREATE INDEX IF NOT EXISTS doctors_slug_active_idx
  ON public.doctors (slug, active);