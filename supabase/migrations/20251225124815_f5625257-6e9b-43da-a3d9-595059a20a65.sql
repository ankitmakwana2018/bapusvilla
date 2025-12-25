-- Create table for date-wise room pricing
CREATE TABLE public.room_pricing (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  room_type_id UUID NOT NULL REFERENCES public.room_types(id) ON DELETE CASCADE,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  price NUMERIC NOT NULL,
  label TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  CONSTRAINT valid_date_range CHECK (end_date >= start_date)
);

-- Enable RLS
ALTER TABLE public.room_pricing ENABLE ROW LEVEL SECURITY;

-- Anyone can view pricing for rooms
CREATE POLICY "Anyone can view room pricing"
ON public.room_pricing
FOR SELECT
USING (true);

-- Property owners can manage pricing for their rooms
CREATE POLICY "Owners can manage room pricing"
ON public.room_pricing
FOR ALL
USING (
  EXISTS (
    SELECT 1 FROM room_types rt
    JOIN properties p ON p.id = rt.property_id
    WHERE rt.id = room_pricing.room_type_id
    AND p.owner_id = auth.uid()
  )
);

-- Create index for efficient date range queries
CREATE INDEX idx_room_pricing_dates ON public.room_pricing (room_type_id, start_date, end_date);