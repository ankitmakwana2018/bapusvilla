// Sends a booking notification email after a guest, owner or admin action.
// The email content is built on the server from the saved booking, never from the request.
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { z } from 'npm:zod@3';
import { bookingAccess, callerId, serviceClient } from '../_shared/auth.ts';
import { sendBookingEmail } from '../_shared/bookingEmails.ts';

const Body = z.object({
  booking_id: z.string().uuid(),
  event: z.enum(['booking_created', 'booking_confirmed', 'payment_received']),
});

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  try {
    const admin = serviceClient();
    const userId = await callerId(admin, req);
    if (!userId) return json({ error: 'Please sign in' }, 401);

    const parsed = Body.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return json({ error: parsed.error.flatten().fieldErrors }, 400);
    const { booking_id, event } = parsed.data;

    const { data: booking } = await admin.from('bookings').select('id, user_id, property_id, status, payment_status').eq('id', booking_id).maybeSingle();
    if (!booking) return json({ error: 'Booking not found' }, 404);
    const access = await bookingAccess(admin, userId, booking);
    if (!access) return json({ error: 'Not allowed' }, 403);

    // The email must match the booking's saved state, and only staff announce confirmations and payments.
    const matches =
      (event === 'booking_created' && booking.status === 'pending') ||
      (event === 'booking_confirmed' && booking.status === 'confirmed' && access !== 'guest') ||
      (event === 'payment_received' && booking.payment_status === 'paid' && access !== 'guest');
    if (!matches) return json({ error: 'This email does not match the booking status' }, 409);

    // The provider's error stays in the server log; the caller only learns whether the email went out.
    const result = await sendBookingEmail(admin, booking_id, event);
    return json({ sent: result.sent, skipped: result.skipped === true });
  } catch (error) {
    console.error('send-booking-email error:', error);
    return json({ error: error instanceof Error ? error.message : 'Unexpected error' }, 500);
  }
});
