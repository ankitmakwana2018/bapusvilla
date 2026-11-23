ALTER TABLE public.room_types ADD COLUMN extra_bed_price numeric NOT NULL DEFAULT 0 CHECK (extra_bed_price >= 0);
ALTER TABLE public.bookings ADD COLUMN room_count integer NOT NULL DEFAULT 1 CHECK (room_count >= 1), ADD COLUMN guest_allocation integer[], ADD COLUMN extra_bed_total numeric NOT NULL DEFAULT 0 CHECK (extra_bed_total >= 0);
CREATE OR REPLACE FUNCTION public.price_new_room_booking() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE r public.room_types%ROWTYPE; n integer; i integer; remaining integer; allocations integer[] := '{}'; room_sum numeric := 0; night date; rate numeric;
BEGIN
  SELECT * INTO r FROM public.room_types WHERE id = NEW.room_type_id;
  IF NOT FOUND OR r.property_id <> NEW.property_id THEN RAISE EXCEPTION 'Select a valid room for this property'; END IF;
  IF NEW.check_out <= NEW.check_in THEN RAISE EXCEPTION 'Check-out must be after check-in'; END IF;
  IF NEW.guests_count < 1 OR NEW.room_count < 1 OR NEW.room_count > r.total_rooms THEN RAISE EXCEPTION 'Select a valid number of guests and rooms'; END IF;
  IF NEW.guests_count > (r.max_occupancy + 1) * NEW.room_count THEN RAISE EXCEPTION 'Only one extra guest is allowed per room. Add another room and split your guests.'; END IF;
  IF NEW.guests_count < NEW.room_count THEN RAISE EXCEPTION 'Each room must have at least one guest'; END IF;
  n := NEW.check_out - NEW.check_in;
  remaining := NEW.guests_count;
  FOR i IN 1..NEW.room_count LOOP
    allocations := array_append(allocations, (remaining + NEW.room_count - i) / (NEW.room_count - i + 1));
    remaining := remaining - allocations[i];
  END LOOP;
  NEW.guest_allocation := allocations;
  NEW.extra_bed_total := greatest(0, NEW.guests_count - r.max_occupancy * NEW.room_count) * r.extra_bed_price * n;
  FOR night IN SELECT generate_series(NEW.check_in::timestamp, (NEW.check_out - 1)::timestamp, interval '1 day')::date LOOP
    SELECT price INTO rate FROM public.room_pricing WHERE room_type_id = r.id AND start_date <= night AND end_date >= night ORDER BY created_at, id LIMIT 1;
    room_sum := room_sum + coalesce(rate, r.base_price) * NEW.room_count;
  END LOOP;
  NEW.total_amount := room_sum + NEW.extra_bed_total + round((room_sum + NEW.extra_bed_total) * 0.18);
  RETURN NEW;
END;
$$;
CREATE TRIGGER price_new_room_booking BEFORE INSERT ON public.bookings FOR EACH ROW EXECUTE FUNCTION public.price_new_room_booking();