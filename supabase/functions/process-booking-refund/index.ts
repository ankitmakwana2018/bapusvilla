// Runs after a booking is cancelled: sends the saved refund amount back through Razorpay
// (once), records the outcome on the booking and emails the guest.
// deno-lint-ignore-file no-explicit-any
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { z } from 'npm:zod@3';
import { bookingAccess, callerId, serviceClient } from '../_shared/auth.ts';
import { sendBookingEmail } from '../_shared/bookingEmails.ts';
import { razorpay } from '../_shared/razorpay.ts';
import { refundDecision } from '../_shared/refundRules.ts';

const Body = z.object({ booking_id: z.string().uuid() });
const NO_PAYMENT = 'No online Razorpay payment was found for this booking (it may have been paid in cash). Refund it manually.';

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });

/** Finds the captured Razorpay payment for a booking: the saved one, else by the order receipt (= booking id). */
async function findPayment(booking: any): Promise<any | null> {
  if (booking.razorpay_payment_id) return await razorpay(`payments/${booking.razorpay_payment_id}`);
  const orders = await razorpay(`orders?receipt=${encodeURIComponent(booking.id)}&count=100`);
  for (const order of orders?.items ?? []) {
    if (order.receipt !== booking.id || !(order.amount_paid > 0)) continue;
    const payments = await razorpay(`orders/${order.id}/payments`);
    const captured = (payments?.items ?? []).find((p: any) => p.status === 'captured');
    if (captured) return captured;
  }
  return null;
}

async function sendRefund(booking: any, paise: number) {
  const payment = await findPayment(booking);
  if (!payment) return { refund_status: 'manual', refund_error: NO_PAYMENT };
  if (payment.status !== 'captured') {
    return { refund_status: 'failed', refund_error: `The Razorpay payment is "${payment.status}", so it cannot be refunded yet.` };
  }
  const cancelRef = String(booking.cancelled_at ?? '');
  const existing = await razorpay(`payments/${payment.id}/refunds`);
  let refund = (existing?.items ?? []).find((r: any) => r.notes?.booking_id === booking.id && r.notes?.cancel_ref === cancelRef);
  if (!refund) {
    const refundable = Number(payment.amount) - Number(payment.amount_refunded ?? 0);
    if (paise > refundable) {
      return { refund_status: 'failed', refund_error: 'The refund is larger than the amount still refundable on this payment.', razorpay_payment_id: payment.id };
    }
    refund = await razorpay(`payments/${payment.id}/refund`, {
      method: 'POST',
      body: { amount: paise, speed: 'normal', notes: { booking_id: booking.id, cancel_ref: cancelRef } },
    });
  }
  return {
    refund_status: 'processed', refund_error: null, razorpay_refund_id: refund.id,
    razorpay_payment_id: payment.id, razorpay_order_id: payment.order_id ?? booking.razorpay_order_id,
    refunded_at: new Date().toISOString(),
  };
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  try {
    const admin = serviceClient();
    const userId = await callerId(admin, req);
    if (!userId) return json({ error: 'Please sign in' }, 401);

    const parsed = Body.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return json({ error: parsed.error.flatten().fieldErrors }, 400);
    const bookingId = parsed.data.booking_id;

    const { data: booking } = await admin.from('bookings').select('*').eq('id', bookingId).maybeSingle();
    if (!booking) return json({ error: 'Booking not found' }, 404);
    const access = await bookingAccess(admin, userId, booking);
    if (!access) return json({ error: 'Not allowed' }, 403);
    if (booking.status !== 'cancelled') return json({ error: 'Only a cancelled booking can be refunded' }, 409);

    let newlyProcessed = false;
    const decision = refundDecision(booking);
    if (decision.action === 'refund') {
      // Claim the refund so two requests can never both send money.
      let { data: claimed } = await admin.from('bookings').update({ refund_status: 'processing', refund_error: null })
        .eq('id', bookingId).eq('status', 'cancelled')
        .or('refund_status.is.null,refund_status.in.(pending,failed,manual)').select('id');
      if (!claimed?.length && access === 'admin') {
        // An admin may restart a refund that has been stuck mid-way for over two minutes.
        const cutoff = new Date(Date.now() - 2 * 60 * 1000).toISOString();
        ({ data: claimed } = await admin.from('bookings').update({ refund_status: 'processing', refund_error: null })
          .eq('id', bookingId).eq('refund_status', 'processing').lt('updated_at', cutoff).select('id'));
      }
      if (claimed?.length) {
        let outcome: Record<string, unknown>;
        try {
          outcome = await sendRefund(booking, decision.paise);
        } catch (error) {
          console.error('Razorpay refund failed:', error);
          outcome = { refund_status: 'failed', refund_error: error instanceof Error ? error.message : 'Refund failed' };
        }
        const { error: saveError } = await admin.from('bookings').update(outcome).eq('id', bookingId);
        if (saveError) console.error('Saving refund outcome failed:', saveError);
        newlyProcessed = outcome.refund_status === 'processed';
      }
    }

    const mail = await sendBookingEmail(admin, bookingId, 'booking_cancelled');
    if (mail.skipped && newlyProcessed) await sendBookingEmail(admin, bookingId, 'refund_processed');

    const { data: fresh } = await admin.from('bookings')
      .select('refund_status, refund_amount, refund_percentage, refund_error').eq('id', bookingId).maybeSingle();
    return json({
      refund_status: fresh?.refund_status ?? null,
      refund_amount: Number(fresh?.refund_amount ?? 0),
      refund_percentage: Number(fresh?.refund_percentage ?? 0),
      // Only staff see the technical reason a refund did not go through.
      refund_error: access === 'guest' ? null : fresh?.refund_error ?? null,
    });
  } catch (error) {
    console.error('process-booking-refund error:', error);
    return json({ error: error instanceof Error ? error.message : 'Unexpected error' }, 500);
  }
});
