-- Add payment_status column to bookings table
ALTER TABLE public.bookings 
ADD COLUMN payment_status text NOT NULL DEFAULT 'pending';

-- Add check constraint for valid payment statuses
ALTER TABLE public.bookings 
ADD CONSTRAINT bookings_payment_status_check 
CHECK (payment_status IN ('pending', 'paid', 'refunded'));