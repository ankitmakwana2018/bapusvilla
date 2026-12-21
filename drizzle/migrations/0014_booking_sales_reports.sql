CREATE OR REPLACE FUNCTION public.booking_report(_from date, _to date, _basis text DEFAULT 'booked')
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = public
AS $$
WITH me AS (
  SELECT public.has_role(auth.uid(), 'admin'::public.app_role) AS is_admin
), f AS (
  SELECT x.*,
    CASE WHEN x.is_paid THEN x.total_amount ELSE 0 END AS gross,
    CASE WHEN x.is_paid AND x.is_cancelled THEN coalesce(x.refund_amount, 0) ELSE 0 END AS refund,
    CASE WHEN x.is_paid AND NOT x.is_cancelled THEN x.tax_amount ELSE 0 END AS tax,
    CASE WHEN x.is_paid AND NOT x.is_cancelled THEN x.commission_amount ELSE 0 END AS commission,
    CASE WHEN NOT x.is_paid AND NOT x.is_cancelled THEN x.total_amount ELSE 0 END AS unpaid,
    CASE WHEN x.is_cancelled THEN 0 ELSE greatest(x.check_out - x.check_in, 0) * x.room_count END AS room_nights
  FROM (
    SELECT bk.id, bk.property_id, bk.room_type_id, bk.status, bk.total_amount, bk.refund_amount,
      bk.tax_amount, bk.commission_amount, bk.check_in, bk.check_out, bk.room_count,
      p.name AS property_name, p.city, p.state, rt.name AS room_name,
      bk.payment_status IN ('paid', 'refunded') AS is_paid,
      bk.status = 'cancelled' AS is_cancelled,
      CASE WHEN _basis = 'checkin' THEN bk.check_in
           ELSE (bk.created_at AT TIME ZONE 'Asia/Kolkata')::date END AS report_date
    FROM public.bookings bk
    JOIN public.properties p ON p.id = bk.property_id
    JOIN public.room_types rt ON rt.id = bk.room_type_id
  ) x
  WHERE x.report_date BETWEEN _from AND _to
)
SELECT jsonb_build_object(
  'is_admin', (SELECT is_admin FROM me),
  'totals', (
    SELECT jsonb_build_object(
      'bookings', count(*),
      'cancelled', count(*) FILTER (WHERE is_cancelled),
      'paid_bookings', count(*) FILTER (WHERE is_paid),
      'room_nights', coalesce(sum(room_nights), 0),
      'gross', coalesce(sum(gross), 0),
      'refunds', coalesce(sum(refund), 0),
      'net', coalesce(sum(gross - refund), 0),
      'tax', coalesce(sum(tax), 0),
      'unpaid', coalesce(sum(unpaid), 0),
      'commission', CASE WHEN (SELECT is_admin FROM me) THEN coalesce(sum(commission), 0) END
    ) FROM f
  ),
  'by_month', coalesce((
    SELECT jsonb_agg(to_jsonb(m) ORDER BY m.month) FROM (
      SELECT to_char(date_trunc('month', report_date), 'YYYY-MM') AS month,
        count(*) AS bookings, coalesce(sum(room_nights), 0) AS room_nights,
        coalesce(sum(gross), 0) AS gross, coalesce(sum(refund), 0) AS refunds,
        coalesce(sum(gross - refund), 0) AS net
      FROM f GROUP BY 1
    ) m
  ), '[]'::jsonb),
  'by_property', coalesce((
    SELECT jsonb_agg(to_jsonb(r) ORDER BY r.net DESC, r.bookings DESC, r.property_id) FROM (
      SELECT property_id, property_name AS name, city, state,
        count(*) AS bookings, count(*) FILTER (WHERE is_cancelled) AS cancelled,
        coalesce(sum(room_nights), 0) AS room_nights,
        coalesce(sum(gross), 0) AS gross, coalesce(sum(refund), 0) AS refunds,
        coalesce(sum(gross - refund), 0) AS net,
        CASE WHEN (SELECT is_admin FROM me) THEN coalesce(sum(commission), 0) END AS commission
      FROM f GROUP BY property_id, property_name, city, state
    ) r
  ), '[]'::jsonb),
  'by_area', coalesce((
    SELECT jsonb_agg(to_jsonb(a) ORDER BY a.net DESC, a.bookings DESC, a.city) FROM (
      SELECT city, coalesce(state, '') AS state,
        count(DISTINCT property_id) AS properties, count(*) AS bookings,
        count(*) FILTER (WHERE is_cancelled) AS cancelled,
        coalesce(sum(room_nights), 0) AS room_nights,
        coalesce(sum(gross), 0) AS gross, coalesce(sum(refund), 0) AS refunds,
        coalesce(sum(gross - refund), 0) AS net
      FROM f GROUP BY city, coalesce(state, '')
    ) a
  ), '[]'::jsonb),
  'by_room', coalesce((
    SELECT jsonb_agg(to_jsonb(r) ORDER BY r.net DESC, r.bookings DESC, r.room_type_id) FROM (
      SELECT room_type_id, room_name AS name, property_name,
        count(*) AS bookings, coalesce(sum(room_nights), 0) AS room_nights,
        coalesce(sum(gross - refund), 0) AS net
      FROM f GROUP BY room_type_id, room_name, property_name
    ) r
  ), '[]'::jsonb),
  'by_status', coalesce((
    SELECT jsonb_agg(to_jsonb(s) ORDER BY s.bookings DESC, s.status) FROM (
      SELECT status, count(*) AS bookings, coalesce(sum(total_amount), 0) AS booked_value,
        coalesce(sum(gross - refund), 0) AS net
      FROM f GROUP BY status
    ) s
  ), '[]'::jsonb)
);
$$;

REVOKE ALL ON FUNCTION public.booking_report(date, date, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.booking_report(date, date, text) TO authenticated, service_role;