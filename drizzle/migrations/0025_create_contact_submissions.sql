CREATE TABLE public.contact_submissions (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 created_at timestamptz NOT NULL DEFAULT now(),
 name text NOT NULL CHECK (char_length(btrim(name)) BETWEEN 1 AND 100),
 email text NOT NULL CHECK (char_length(email) BETWEEN 3 AND 255 AND email ~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'),
 phone text NOT NULL DEFAULT '' CHECK (char_length(phone) <= 30 AND phone ~ '^[0-9+() .-]*$'),
 subject text NOT NULL CHECK (subject IN ('booking','general','feedback','partnership')),
 message text NOT NULL CHECK (char_length(btrim(message)) BETWEEN 1 AND 3000),
 email_status text NOT NULL DEFAULT 'pending' CHECK (email_status IN ('pending','sent','failed','suppressed','spam'))
);
GRANT SELECT ON public.contact_submissions TO authenticated;
GRANT ALL ON public.contact_submissions TO service_role;
ALTER TABLE public.contact_submissions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Active admins read contact messages" ON public.contact_submissions FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role));
CREATE INDEX contact_submissions_created_at_idx ON public.contact_submissions (created_at DESC, id DESC);