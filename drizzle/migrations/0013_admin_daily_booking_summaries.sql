CREATE TABLE public.daily_booking_summaries (
 summary_date date PRIMARY KEY,
 status text NOT NULL CHECK (status IN ('processing','completed','failed')),
 summary text,
 metrics jsonb NOT NULL,
 snapshot_at timestamptz NOT NULL DEFAULT now(),
 generated_at timestamptz,
 failure_message text
);
GRANT SELECT ON public.daily_booking_summaries TO authenticated;
GRANT ALL ON public.daily_booking_summaries TO service_role;
ALTER TABLE public.daily_booking_summaries ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Active admins read daily summaries" ON public.daily_booking_summaries FOR SELECT TO authenticated USING ((select public.has_role((select auth.uid()), 'admin')) AND EXISTS (SELECT 1 FROM public.profiles WHERE id=(select auth.uid()) AND is_active=true));
CREATE INDEX IF NOT EXISTS bookings_created_at_summary_idx ON public.bookings(created_at);
CREATE FUNCTION public.daily_booking_metrics(_day date, _at timestamptz) RETURNS jsonb LANGUAGE sql STABLE SECURITY INVOKER SET search_path=public AS $$
 WITH daily AS (
 SELECT b.* FROM public.bookings b WHERE b.created_at >= (_day::timestamp AT TIME ZONE 'Asia/Kolkata') AND b.created_at < ((_day+1)::timestamp AT TIME ZONE 'Asia/Kolkata') AND b.created_at <= _at
 ), totals AS (
 SELECT count(*) AS booking_count, count(DISTINCT property_id) AS property_count,
 count(*) FILTER (WHERE status='pending') AS pending_count,
 count(*) FILTER (WHERE status='confirmed') AS confirmed_count,
 count(*) FILTER (WHERE status='cancelled') AS cancelled_count,
 count(*) FILTER (WHERE status='completed') AS completed_count,
 count(*) FILTER (WHERE payment_status='paid') AS paid_count,
 coalesce(sum(total_amount),0) AS booked_value,
 coalesce(sum(total_amount) FILTER (WHERE payment_status='paid'),0) AS paid_value,
 coalesce(sum(refund_amount),0) AS refund_value FROM daily
 ), top_properties AS (
 SELECT p.name AS property_name, count(*) AS booking_count, coalesce(sum(d.total_amount),0) AS booked_value FROM daily d JOIN public.properties p ON p.id=d.property_id GROUP BY p.id,p.name ORDER BY count(*) DESC,p.id LIMIT 10
 ) SELECT to_jsonb(totals) || jsonb_build_object('top_properties',coalesce((SELECT jsonb_agg(top_properties) FROM top_properties),'[]'::jsonb)) FROM totals;
$$;
REVOKE ALL ON FUNCTION public.daily_booking_metrics(date,timestamptz) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.daily_booking_metrics(date,timestamptz) TO service_role;