ALTER TABLE public.room_types ADD COLUMN meal_options jsonb NOT NULL DEFAULT '{}'::jsonb;
ALTER TABLE public.bookings ADD COLUMN selected_meals text[] NOT NULL DEFAULT '{}', ADD COLUMN meal_details jsonb NOT NULL DEFAULT '[]'::jsonb, ADD COLUMN meal_total numeric NOT NULL DEFAULT 0;
CREATE OR REPLACE FUNCTION public.validate_room_meals() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
DECLARE meal text; option jsonb;
BEGIN
  IF jsonb_typeof(NEW.meal_options) <> 'object' THEN RAISE EXCEPTION 'Meal options must be an object'; END IF;
  FOR meal IN SELECT jsonb_object_keys(NEW.meal_options) LOOP
    IF meal NOT IN ('breakfast', 'lunch', 'dinner') THEN RAISE EXCEPTION 'Invalid meal option'; END IF;
    option := NEW.meal_options->meal;
    IF jsonb_typeof(option) <> 'object' OR jsonb_typeof(option->'available') IS DISTINCT FROM 'boolean' OR jsonb_typeof(option->'price') IS DISTINCT FROM 'number' THEN RAISE EXCEPTION 'Each meal needs availability and a price'; END IF;
    IF (option->>'price')::numeric < 0 THEN RAISE EXCEPTION 'Meal prices cannot be negative'; END IF;
  END LOOP;
  RETURN NEW;
END;
$$;
CREATE TRIGGER validate_room_meals BEFORE INSERT OR UPDATE OF meal_options ON public.room_types FOR EACH ROW EXECUTE FUNCTION public.validate_room_meals();
CREATE OR REPLACE FUNCTION public.price_new_room_booking() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE r public.room_types%ROWTYPE; n integer; i integer; remaining integer; allocations integer[] := '{}'; room_sum numeric := 0; night date; rate numeric; meal text; option jsonb; meal_price numeric; quantity integer; subtotal numeric;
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
  IF EXISTS (SELECT 1 FROM unnest(NEW.selected_meals) AS m WHERE m IS NULL OR m NOT IN ('breakfast','lunch','dinner') OR coalesce((r.meal_options->m->>'available')::boolean, false) = false) THEN RAISE EXCEPTION 'A selected meal is not available for this room'; END IF;
  IF coalesce((r.meal_options->'breakfast'->>'available')::boolean, false) AND coalesce((r.meal_options->'breakfast'->>'price')::numeric, 0) = 0 THEN
    NEW.selected_meals := array_append(NEW.selected_meals, 'breakfast');
  END IF;
  NEW.selected_meals := ARRAY(SELECT DISTINCT m FROM unnest(NEW.selected_meals) AS m ORDER BY m);
  NEW.meal_total := 0;
  NEW.meal_details := '[]'::jsonb;
  quantity := NEW.guests_count * n;
  FOREACH meal IN ARRAY ARRAY['breakfast','lunch','dinner'] LOOP
    IF meal = ANY(NEW.selected_meals) THEN
      option := r.meal_options->meal;
      meal_price := coalesce((option->>'price')::numeric, 0);
      NEW.meal_total := NEW.meal_total + meal_price * quantity;
      NEW.meal_details := NEW.meal_details || jsonb_build_array(jsonb_build_object('meal', meal, 'price', meal_price, 'quantity', quantity, 'total', meal_price * quantity));
    END IF;
  END LOOP;
  subtotal := room_sum + NEW.extra_bed_total + NEW.meal_total;
  NEW.total_amount := subtotal + round(subtotal * 0.18);
  RETURN NEW;
END;
$$;