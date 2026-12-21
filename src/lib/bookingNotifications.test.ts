import { describe, expect, it } from 'vitest';
import { refundDecision } from '../../supabase/functions/_shared/refundRules';
import { refundStatusLabel } from './bookingNotifications';

const cancelledPaid = { status: 'cancelled', payment_status: 'paid', total_amount: 16614, refund_amount: 14080, refund_status: 'pending' };

describe('automatic refund rule', () => {
  it('sends the saved refund amount of a cancelled, paid booking', () => {
    expect(refundDecision(cancelledPaid)).toEqual({ action: 'refund', paise: 1408000 });
  });
  it('never sends a refund twice', () => {
    expect(refundDecision({ ...cancelledPaid, refund_status: 'processed' })).toEqual({ action: 'none', reason: 'already_refunded' });
  });
  it('retries a refund that failed earlier', () => {
    expect(refundDecision({ ...cancelledPaid, refund_status: 'failed' }).action).toBe('refund');
  });
  it('sends nothing for unpaid bookings or a 0% refund', () => {
    expect(refundDecision({ ...cancelledPaid, payment_status: 'pending' })).toEqual({ action: 'none', reason: 'nothing_to_refund' });
    expect(refundDecision({ ...cancelledPaid, refund_amount: 0 })).toEqual({ action: 'none', reason: 'nothing_to_refund' });
  });
  it('sends nothing while the booking is not cancelled', () => {
    expect(refundDecision({ ...cancelledPaid, status: 'confirmed' })).toEqual({ action: 'none', reason: 'not_cancelled' });
  });
  it('refuses a refund larger than the booking total', () => {
    expect(refundDecision({ ...cancelledPaid, refund_amount: 20000 })).toEqual({ action: 'none', reason: 'invalid_amount' });
  });
});

describe('refund status wording', () => {
  it('hides failure details from guests', () => {
    expect(refundStatusLabel('failed', 'guest')).toBe('Our team is processing your refund');
    expect(refundStatusLabel('failed', 'admin')).toBe('Automatic refund failed');
  });
});
