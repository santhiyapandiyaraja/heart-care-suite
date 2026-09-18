ALTER TABLE public.consultations
  ADD COLUMN IF NOT EXISTS doctor_id uuid REFERENCES public.doctors(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS payment_order_id text,
  ADD COLUMN IF NOT EXISTS payment_id text,
  ADD COLUMN IF NOT EXISTS payment_status text NOT NULL DEFAULT 'created',
  ADD COLUMN IF NOT EXISTS payment_verified_at timestamptz;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'consultations_payment_status_check'
      AND conrelid = 'public.consultations'::regclass
  ) THEN
    ALTER TABLE public.consultations
      ADD CONSTRAINT consultations_payment_status_check
      CHECK (payment_status IN ('created', 'success', 'failed', 'cancelled', 'pending'));
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS consultations_payment_order_idx
  ON public.consultations (payment_order_id);

CREATE INDEX IF NOT EXISTS consultations_patient_created_idx
  ON public.consultations (patient_id, created_at DESC);