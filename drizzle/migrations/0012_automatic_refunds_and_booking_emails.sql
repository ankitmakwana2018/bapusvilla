ALTER TABLE public.bookings
  ADD COLUMN razorpay_order_id text,
  ADD COLUMN razorpay_payment_id text,
  ADD COLUMN razorpay_refund_id text,
  ADD COLUMN refund_status text CHECK (refund_status IN ('not_required','pending','processing','processed','failed','manual')),
  ADD COLUMN refund_error text,
  ADD COLUMN refunded_at timestamptz;

CREATE OR REPLACE FUNCTION public.protect_booking_payment_fields()
RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public' AS $$
BEGIN
  IF current_user IN ('service_role', 'postgres', 'supabase_admin') THEN RETURN NEW; END IF;
  IF TG_OP = 'INSERT' THEN
    NEW.payment_status := 'pending';
    NEW.razorpay_order_id := NULL; NEW.razorpay_payment_id := NULL; NEW.razorpay_refund_id := NULL;
    NEW.refund_status := NULL; NEW.refund_error := NULL; NEW.refunded_at := NULL;
    NEW.refund_amount := NULL; NEW.refund_percentage := NULL; NEW.cancelled_at := NULL; NEW.cancelled_by := NULL;
    RETURN NEW;
  END IF;
  IF NEW.razorpay_order_id IS DISTINCT FROM OLD.razorpay_order_id
     OR NEW.razorpay_payment_id IS DISTINCT FROM OLD.razorpay_payment_id
     OR NEW.razorpay_refund_id IS DISTINCT FROM OLD.razorpay_refund_id
     OR NEW.refund_status IS DISTINCT FROM OLD.refund_status
     OR NEW.refund_error IS DISTINCT FROM OLD.refund_error
     OR NEW.refunded_at IS DISTINCT FROM OLD.refunded_at
     OR NEW.refund_amount IS DISTINCT FROM OLD.refund_amount
     OR NEW.refund_percentage IS DISTINCT FROM OLD.refund_percentage
     OR NEW.cancelled_at IS DISTINCT FROM OLD.cancelled_at
     OR NEW.cancelled_by IS DISTINCT FROM OLD.cancelled_by THEN
    RAISE EXCEPTION 'Payment and refund details can only be changed by the payment system';
  END IF;
  RETURN NEW;
END $$;

CREATE TRIGGER protect_booking_payment_fields BEFORE INSERT OR UPDATE ON public.bookings
  FOR EACH ROW EXECUTE FUNCTION public.protect_booking_payment_fields();

CREATE OR REPLACE FUNCTION public.admin_cancel_booking(_booking_id uuid, _refund_percentage numeric)
 RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE b public.bookings%ROWTYPE; amt numeric;
BEGIN
  IF auth.uid() IS NULL OR NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'Admin privileges required'; END IF;
  IF _refund_percentage IS NULL OR _refund_percentage < 0 OR _refund_percentage > 100 THEN RAISE EXCEPTION 'Refund percentage must be between 0 and 100'; END IF;
  SELECT * INTO b FROM public.bookings WHERE id = _booking_id FOR UPDATE;
  IF NOT FOUND OR b.status NOT IN ('pending', 'confirmed') THEN RAISE EXCEPTION 'Booking cannot be cancelled'; END IF;
  amt := CASE WHEN b.payment_status = 'paid' THEN round(b.total_amount * _refund_percentage / 100) ELSE 0 END;
  UPDATE public.bookings SET status = 'cancelled', refund_percentage = _refund_percentage, refund_amount = amt,
    refund_status = CASE WHEN b.refund_status = 'processed' THEN 'processed' WHEN amt > 0 THEN 'pending' ELSE 'not_required' END,
    refund_error = NULL, cancelled_at = now(), cancelled_by = 'admin', updated_at = now() WHERE id = b.id;
  RETURN jsonb_build_object('refund_percentage', _refund_percentage, 'refund_amount', amt, 'subtotal_amount', b.subtotal_amount, 'tax_amount', b.tax_amount, 'total_amount', b.total_amount, 'paid', b.payment_status = 'paid');
END $function$;

CREATE OR REPLACE FUNCTION public.cancel_booking_with_refund(_booking_id uuid)
 RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE b public.bookings%ROWTYPE; pct numeric; amt numeric;
BEGIN
  SELECT * INTO b FROM public.bookings WHERE id = _booking_id AND user_id = auth.uid() FOR UPDATE;
  IF NOT FOUND OR b.status NOT IN ('pending', 'confirmed') THEN RAISE EXCEPTION 'Booking cannot be cancelled'; END IF;
  pct := public.booking_refund_percentage(b.check_in, now());
  -- 100% returns the price before tax (only tax is kept); lower tiers are a share of the full amount paid.
  amt := CASE WHEN b.payment_status <> 'paid' THEN 0 WHEN pct >= 100 THEN b.subtotal_amount ELSE round(b.total_amount * pct / 100) END;
  UPDATE public.bookings SET status = 'cancelled', refund_percentage = pct, refund_amount = amt,
    refund_status = CASE WHEN b.refund_status = 'processed' THEN 'processed' WHEN amt > 0 THEN 'pending' ELSE 'not_required' END,
    refund_error = NULL, cancelled_at = now(), cancelled_by = 'guest', updated_at = now() WHERE id = b.id;
  RETURN jsonb_build_object('refund_percentage', pct, 'refund_amount', amt, 'subtotal_amount', b.subtotal_amount, 'tax_amount', b.tax_amount, 'total_amount', b.total_amount, 'paid', b.payment_status = 'paid');
END $function$;

CREATE TABLE public.booking_email_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id uuid NOT NULL REFERENCES public.bookings(id) ON DELETE CASCADE,
  event text NOT NULL,
  dedupe_key text NOT NULL DEFAULT '',
  recipient text NOT NULL,
  status text NOT NULL DEFAULT 'sending',
  error text,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (booking_id, event, dedupe_key)
);
GRANT SELECT ON public.booking_email_log TO authenticated;
GRANT ALL ON public.booking_email_log TO service_role;
ALTER TABLE public.booking_email_log ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins can view booking email log" ON public.booking_email_log FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));