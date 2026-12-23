CREATE OR REPLACE FUNCTION public.review_owner_price_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE pid uuid;
BEGIN
  -- Server code and admins set prices freely; an owner's change on a live or approved listing needs a fresh admin review.
  IF auth.uid() IS NULL OR public.has_role(auth.uid(), 'admin') THEN RETURN NULL; END IF;
  IF TG_TABLE_NAME = 'room_types' THEN
    IF TG_OP = 'UPDATE' AND NEW.base_price = OLD.base_price AND NEW.extra_bed_price = OLD.extra_bed_price
       AND NEW.meal_options = OLD.meal_options AND NEW.property_id = OLD.property_id THEN
      RETURN NULL;
    END IF;
    pid := NEW.property_id;
  ELSIF TG_OP = 'DELETE' THEN
    SELECT property_id INTO pid FROM public.room_types WHERE id = OLD.room_type_id;
  ELSE
    IF TG_OP = 'UPDATE' AND NEW.price = OLD.price AND NEW.start_date = OLD.start_date
       AND NEW.end_date = OLD.end_date AND NEW.room_type_id = OLD.room_type_id THEN
      RETURN NULL;
    END IF;
    SELECT property_id INTO pid FROM public.room_types WHERE id = NEW.room_type_id;
  END IF;
  UPDATE public.properties SET is_published = false, status = 'pending'
  WHERE id = pid AND (is_published OR status = 'approved');
  RETURN NULL;
END $function$;