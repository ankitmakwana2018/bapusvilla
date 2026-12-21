import { supabase } from '@/integrations/supabase/client';

export type BookingEmailEvent = 'booking_created' | 'booking_confirmed' | 'payment_received';

export interface RefundOutcome {
  refund_status: string | null;
  refund_amount: number;
  refund_percentage: number;
  refund_error: string | null;
}

/** Asks the server to email the guest about a booking event. Returns whether the email went out. */
export async function notifyBooking(bookingId: string, event: BookingEmailEvent): Promise<boolean> {
  try {
    const { data, error } = await supabase.functions.invoke('send-booking-email', { body: { booking_id: bookingId, event } });
    return !error && data?.sent === true;
  } catch {
    return false;
  }
}

/**
 * Runs after a booking is cancelled: the server sends the saved refund through Razorpay
 * and emails the guest. Returns null when the request itself failed (the refund stays pending).
 */
export async function settleCancellation(bookingId: string): Promise<RefundOutcome | null> {
  try {
    const { data, error } = await supabase.functions.invoke('process-booking-refund', { body: { booking_id: bookingId } });
    if (error || !data || data.error) return null;
    return data as RefundOutcome;
  } catch {
    return null;
  }
}

/** Short wording for where a refund stands. Guests never see failure details. */
export function refundStatusLabel(status: string | null | undefined, audience: 'guest' | 'admin'): string {
  switch (status) {
    case 'processed': return audience === 'admin' ? 'Refund sent via Razorpay' : 'Refund sent to your original payment method (5–7 working days)';
    case 'failed': return audience === 'admin' ? 'Automatic refund failed' : 'Our team is processing your refund';
    case 'manual': return audience === 'admin' ? 'Needs manual refund (no Razorpay payment)' : 'Our team is processing your refund';
    case 'pending':
    case 'processing': return 'Refund is being processed';
    default: return '';
  }
}
