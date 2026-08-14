-- ---------------------------------------------------------------
-- Doctors directory (public info) + private verified contact numbers
-- ---------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.doctors (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  name text NOT NULL,
  role text NOT NULL DEFAULT 'Cardiologist',
  exp text,
  city text,
  rating numeric(2,1) NOT NULL DEFAULT 4.5,
  tags text[] NOT NULL DEFAULT '{}',
  fee_appointment_inr integer NOT NULL DEFAULT 300,
  fee_call_15_inr integer NOT NULL DEFAULT 300,
  fee_call_30_inr integer NOT NULL DEFAULT 500,
  phone_verified boolean NOT NULL DEFAULT false,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT ON public.doctors TO anon;
GRANT SELECT ON public.doctors TO authenticated;
GRANT ALL ON public.doctors TO service_role;
ALTER TABLE public.doctors ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Doctors are publicly readable" ON public.doctors;
CREATE POLICY "Doctors are publicly readable" ON public.doctors
  FOR SELECT TO anon, authenticated USING (active);

DROP POLICY IF EXISTS "Admins manage doctors" ON public.doctors;
CREATE POLICY "Admins manage doctors" ON public.doctors
  FOR ALL TO authenticated
  USING (private.has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (private.has_role(auth.uid(), 'admin'::app_role));

CREATE TRIGGER doctors_set_updated_at BEFORE UPDATE ON public.doctors
  FOR EACH ROW EXECUTE FUNCTION public.tg_set_updated_at();

-- Private: real phone numbers never leave the server
CREATE TABLE IF NOT EXISTS private.doctor_contacts (
  doctor_id uuid PRIMARY KEY REFERENCES public.doctors(id) ON DELETE CASCADE,
  phone_e164 text NOT NULL,
  verified boolean NOT NULL DEFAULT false,
  updated_at timestamptz NOT NULL DEFAULT now()
);
REVOKE ALL ON private.doctor_contacts FROM PUBLIC;
GRANT ALL ON private.doctor_contacts TO service_role;

-- ---------------------------------------------------------------
-- Patient phone verification
-- ---------------------------------------------------------------
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS phone_verified boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS phone_verified_at timestamptz;

CREATE TABLE IF NOT EXISTS private.phone_otps (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  phone_e164 text NOT NULL,
  code_hash text NOT NULL,
  attempts integer NOT NULL DEFAULT 0,
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
REVOKE ALL ON private.phone_otps FROM PUBLIC;
GRANT ALL ON private.phone_otps TO service_role;

-- ---------------------------------------------------------------
-- Consultation sessions (paid, telephony-bridged calls)
-- ---------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.consultation_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  doctor_id uuid NOT NULL REFERENCES public.doctors(id) ON DELETE RESTRICT,
  doctor_name text NOT NULL,
  duration_minutes integer NOT NULL CHECK (duration_minutes IN (15, 30)),
  amount_inr integer NOT NULL CHECK (amount_inr >= 0),
  mode text NOT NULL DEFAULT 'test' CHECK (mode IN ('test', 'real')),
  payment_provider text NOT NULL DEFAULT 'razorpay',
  payment_order_id text,
  payment_id text,
  payment_status text NOT NULL DEFAULT 'created'
    CHECK (payment_status IN ('created', 'paid', 'failed', 'cancelled')),
  call_id text,
  call_status text NOT NULL DEFAULT 'pending'
    CHECK (call_status IN ('pending','initiated','ringing','answered','connected','completed','failed','busy','no-answer')),
  status text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending','awaiting_payment','ready','active','completed','expired','failed','cancelled')),
  failure_reason text,
  started_at timestamptz,
  expires_at timestamptz,
  ended_at timestamptz,
  call_duration_seconds integer,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS consultation_sessions_patient_idx ON public.consultation_sessions (patient_id, created_at DESC);
CREATE INDEX IF NOT EXISTS consultation_sessions_doctor_idx ON public.consultation_sessions (doctor_id, created_at DESC);
CREATE INDEX IF NOT EXISTS consultation_sessions_call_idx ON public.consultation_sessions (call_id);

GRANT SELECT ON public.consultation_sessions TO authenticated;
GRANT ALL ON public.consultation_sessions TO service_role;
ALTER TABLE public.consultation_sessions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Patients read own consultation sessions" ON public.consultation_sessions;
CREATE POLICY "Patients read own consultation sessions" ON public.consultation_sessions
  FOR SELECT TO authenticated
  USING (auth.uid() = patient_id
         OR private.has_role(auth.uid(), 'doctor'::app_role)
         OR private.has_role(auth.uid(), 'admin'::app_role));

CREATE TRIGGER consultation_sessions_set_updated_at BEFORE UPDATE ON public.consultation_sessions
  FOR EACH ROW EXECUTE FUNCTION public.tg_set_updated_at();

-- ---------------------------------------------------------------
-- Emergency assistance events
-- ---------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.emergency_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  latitude numeric(9,6),
  longitude numeric(9,6),
  location_label text,
  facility_id text,
  facility_name text,
  facility_phone text,
  facility_distance_km numeric(6,2),
  contact_status text NOT NULL DEFAULT 'none'
    CHECK (contact_status IN ('none','shown','dialled','connected','failed')),
  notification_status text NOT NULL DEFAULT 'none'
    CHECK (notification_status IN ('none','sent','unavailable','failed')),
  created_at timestamptz NOT NULL DEFAULT now(),
  resolved_at timestamptz
);

CREATE INDEX IF NOT EXISTS emergency_events_patient_idx ON public.emergency_events (patient_id, created_at DESC);

GRANT SELECT, INSERT, UPDATE ON public.emergency_events TO authenticated;
GRANT ALL ON public.emergency_events TO service_role;
ALTER TABLE public.emergency_events ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Patients manage own emergency events" ON public.emergency_events;
CREATE POLICY "Patients manage own emergency events" ON public.emergency_events
  FOR ALL TO authenticated
  USING (auth.uid() = patient_id
         OR private.has_role(auth.uid(), 'doctor'::app_role)
         OR private.has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (auth.uid() = patient_id);

-- ---------------------------------------------------------------
-- Seed the existing clinical team (test/demo contact numbers,
-- explicitly flagged unverified until real numbers are configured)
-- ---------------------------------------------------------------
INSERT INTO public.doctors (slug, name, role, exp, city, rating, tags, fee_appointment_inr, fee_call_15_inr, fee_call_30_inr, phone_verified)
VALUES
  ('priya-sharma','Dr. Priya Sharma','Chief Cardiologist','22 yrs','Mumbai',4.9,ARRAY['Interventional','Preventive Cardiology'],300,300,500,false),
  ('michael-chen','Dr. Michael Chen','Electrophysiologist','17 yrs','San Francisco',4.8,ARRAY['Arrhythmia','Pacemakers'],400,400,700,false),
  ('aisha-rahman','Dr. Aisha Rahman','Cardiac Surgeon','19 yrs','Dubai',4.9,ARRAY['Bypass','Valve Repair'],500,500,900,false),
  ('rafael-ortiz','Dr. Rafael Ortiz','Preventive Cardiologist','14 yrs','Madrid',4.7,ARRAY['Lipidology','Lifestyle'],300,300,500,false),
  ('naomi-park','Dr. Naomi Park','Non-Invasive Cardiologist','12 yrs','Seoul',4.8,ARRAY['Echo','Nuclear Cardiology'],300,300,500,false),
  ('elena-rossi','Dr. Elena Rossi','Heart Failure Specialist','16 yrs','Milan',4.9,ARRAY['HF','Transplant'],400,400,700,false)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO private.doctor_contacts (doctor_id, phone_e164, verified)
SELECT id, '+910000000000', false FROM public.doctors
ON CONFLICT (doctor_id) DO NOTHING;