import { describe, expect, it } from 'vitest';
import { adminRefundAmount, guestRefundAmount, hoursUntilCheckIn, refundPercentage } from './cancellationPolicy';

const paid = { subtotal: 10000, tax: 1800, total: 11800, paid: true };

describe('cancellation refund policy', () => {
  it('gives 100% more than 15 days before check-in', () => {
    expect(refundPercentage(15 * 24 + 1)).toBe(100);
  });
  it('gives 50% from 7 to 15 days before check-in', () => {
    expect(refundPercentage(15 * 24)).toBe(50);
    expect(refundPercentage(7 * 24)).toBe(50);
  });
  it('gives 30% from 48 hours to 7 days before check-in', () => {
    expect(refundPercentage(7 * 24 - 1)).toBe(30);
    expect(refundPercentage(48)).toBe(30);
  });
  it('gives no refund less than 48 hours before check-in', () => {
    expect(refundPercentage(47.9)).toBe(0);
    expect(refundPercentage(-5)).toBe(0);
  });
  it('measures time to the start of the check-in day in India', () => {
    expect(hoursUntilCheckIn('2027-01-20', new Date('2027-01-17T18:30:00Z'))).toBe(48);
  });
  it('deducts only taxes on a 100% refund', () => {
    expect(guestRefundAmount(paid, 100)).toBe(10000);
  });
  it('takes 50% and 30% refunds from the full amount paid', () => {
    expect(guestRefundAmount(paid, 50)).toBe(5900);
    expect(guestRefundAmount(paid, 30)).toBe(3540);
    expect(guestRefundAmount(paid, 0)).toBe(0);
  });
  it('refunds nothing on an unpaid booking', () => {
    expect(guestRefundAmount({ ...paid, paid: false }, 100)).toBe(0);
    expect(adminRefundAmount({ ...paid, paid: false }, 100)).toBe(0);
  });
  it('lets the admin refund any share of the full amount paid', () => {
    expect(adminRefundAmount(paid, 100)).toBe(11800);
    expect(adminRefundAmount(paid, 25)).toBe(2950);
  });
});
