// Confirms a Razorpay payment for a booking: checks the signature, checks with Razorpay that the
// order belongs to this booking and was paid in full, then marks the booking paid and emails the guest.
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { z } from 'npm:zod@3';
import { serviceClient } from '../_shared/auth.ts';
import { sendBookingEmail } from '../_shared/bookingEmails.ts';
import { razorpay } from '../_shared/razorpay.ts';

const Body = z.object({
  razorpay_order_id: z.string().min(1).max(100),
  razorpay_payment_id: z.string().min(1).max(100),
  razorpay_signature: z.string().min(1).max(200),
  booking_id: z.string().uuid(),
});

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });

async function hmacSha256(key: string, message: string): Promise<string> {
  const encoder = new TextEncoder();
  const cryptoKey = await crypto.subtle.importKey('raw', encoder.encode(key), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const signature = await crypto.subtle.sign('HMAC', cryptoKey, encoder.encode(message));
  return Array.from(new Uint8Array(signature)).map((b) => b.toString(16).padStart(2, '0')).join('');
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  try {
    const secret = Deno.env.get('RAZORPAY_KEY_SECRET');
    if (!secret) throw new Error('Razorpay credentials not configured');

    const parsed = Body.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return json({ error: 'Invalid payment details' }, 400);
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, booking_id } = parsed.data;

    const expected = await hmacSha256(secret, `${razorpay_order_id}|${razorpay_payment_id}`);
    if (expected !== razorpay_signature) return json({ error: 'Payment verification failed - invalid signature' }, 400);

    const admin = serviceClient();
    const { data: booking } = await admin.from('bookings')
      .select('id, total_amount, payment_status, razorpay_payment_id, status').eq('id', booking_id).maybeSingle();
    if (!booking) return json({ error: 'Booking not found' }, 404);

    // The order must have been created for this booking and paid for its full saved total.
    const order = await razorpay(`orders/${razorpay_order_id}`);
    const duePaise = Math.round(Number(booking.total_amount) * 100);
    if (order.receipt !== booking_id || Number(order.amount) !== duePaise || Number(order.amount_paid) < duePaise) {
      console.error('Order does not match booking', { booking_id, razorpay_order_id, amount: order.amount, amount_paid: order.amount_paid, duePaise });
      return json({ error: 'This payment does not match the booking amount. Please contact support.' }, 409);
    }

    // A booking cancelled while the guest was paying stays cancelled; the payment is still recorded so it can be refunded.
    const { error: updateError } = await admin.from('bookings').update({
      payment_status: 'paid', ...(booking.status === 'cancelled' ? {} : { status: 'confirmed' }),
      razorpay_order_id, razorpay_payment_id, updated_at: new Date().toISOString(),
    }).eq('id', booking_id);
    if (updateError) throw new Error('Failed to update booking status');

    if (booking.status === 'pending') await sendBookingEmail(admin, booking_id, 'booking_confirmed');
    await sendBookingEmail(admin, booking_id, 'payment_received');

    return json({ success: true, message: 'Payment verified and booking confirmed', booking_id, payment_id: razorpay_payment_id });
  } catch (error) {
    console.error('Error verifying payment:', error instanceof Error ? error.message : error);
    return json({ error: 'We could not verify this payment. If money was deducted, please contact support.' }, 500);
  }
});
