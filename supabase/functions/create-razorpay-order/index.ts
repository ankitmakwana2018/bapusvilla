// Creates the Razorpay order for a booking. The amount always comes from the saved booking,
// never from the request, and only the guest who made a confirmed, unpaid booking may pay it.
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { z } from 'npm:zod@3';
import { callerId, serviceClient } from '../_shared/auth.ts';
import { razorpay } from '../_shared/razorpay.ts';

const Body = z.object({ booking_id: z.string().uuid() });

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);
  try {
    const keyId = Deno.env.get('RAZORPAY_KEY_ID');
    if (!keyId) throw new Error('Razorpay credentials not configured');

    const admin = serviceClient();
    const userId = await callerId(admin, req);
    if (!userId) return json({ error: 'Please sign in to pay for your booking.' }, 401);

    const parsed = Body.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return json({ error: 'Invalid booking' }, 400);

    const { data: booking } = await admin.from('bookings')
      .select('id, user_id, status, payment_status, total_amount').eq('id', parsed.data.booking_id).maybeSingle();
    if (!booking || booking.user_id !== userId) return json({ error: 'Booking not found' }, 404);
    if (booking.payment_status !== 'pending') return json({ error: 'This booking has already been paid.' }, 409);
    if (booking.status !== 'confirmed') return json({ error: 'This booking can be paid once it has been confirmed.' }, 409);

    const amountInPaise = Math.round(Number(booking.total_amount) * 100);
    if (!Number.isFinite(amountInPaise) || amountInPaise < 100) return json({ error: 'This booking has no amount to pay.' }, 409);

    const order = await razorpay('orders', {
      method: 'POST',
      body: { amount: amountInPaise, currency: 'INR', receipt: booking.id, notes: { booking_id: booking.id } },
    });
    return json({ orderId: order.id, amount: order.amount, currency: order.currency, keyId });
  } catch (error) {
    console.error('create-razorpay-order error:', error instanceof Error ? error.message : error);
    return json({ error: 'We could not start the payment. Please try again.' }, 500);
  }
});
