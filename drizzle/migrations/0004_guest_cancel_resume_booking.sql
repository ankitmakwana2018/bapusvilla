CREATE OR REPLACE FUNCTION public.cancel_my_booking(_booking_id uuid) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  UPDATE public.bookings SET status = 'cancelled', updated_at = now()
  WHERE id = _booking_id AND user_id = auth.uid()
    AND status IN ('pending','confirmed') AND payment_status <> 'paid';
  IF NOT FOUND THEN RAISE EXCEPTION 'Booking cannot be cancelled'; END IF;
END $$;
CREATE OR REPLACE FUNCTION public.resume_my_booking(_booking_id uuid) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  UPDATE public.bookings SET status = 'pending', updated_at = now()
  WHERE id = _booking_id AND user_id = auth.uid() AND status = 'cancelled' AND check_in >= current_date;
  IF NOT FOUND THEN RAISE EXCEPTION 'Booking cannot be resumed'; END IF;
END $$;
REVOKE ALL ON FUNCTION public.cancel_my_booking(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.resume_my_booking(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.cancel_my_booking(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.resume_my_booking(uuid) TO authenticated;