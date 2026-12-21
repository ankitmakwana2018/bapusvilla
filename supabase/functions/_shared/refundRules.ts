// Pure rule: decides whether a cancelled booking's saved refund should be sent through Razorpay.
export interface RefundBooking {
  status: string;
  payment_status: string;
  total_amount: number | string;
  refund_amount: number | string | null;
  refund_status: string | null;
}

export type RefundDecision =
  | { action: 'refund'; paise: number }
  | { action: 'none'; reason: 'not_cancelled' | 'already_refunded' | 'nothing_to_refund' | 'invalid_amount' };

export function refundDecision(booking: RefundBooking): RefundDecision {
  if (booking.status !== 'cancelled') return { action: 'none', reason: 'not_cancelled' };
  if (booking.refund_status === 'processed') return { action: 'none', reason: 'already_refunded' };
  const amount = Number(booking.refund_amount ?? 0);
  if (booking.payment_status !== 'paid' || !(amount > 0)) return { action: 'none', reason: 'nothing_to_refund' };
  if (amount > Number(booking.total_amount)) return { action: 'none', reason: 'invalid_amount' };
  return { action: 'refund', paise: Math.round(amount * 100) };
}
