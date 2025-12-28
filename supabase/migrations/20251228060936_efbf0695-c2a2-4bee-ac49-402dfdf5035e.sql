-- Add Google Maps link and contact details columns to properties table
ALTER TABLE public.properties 
ADD COLUMN IF NOT EXISTS google_map_link text,
ADD COLUMN IF NOT EXISTS contact_email text,
ADD COLUMN IF NOT EXISTS contact_phone text;