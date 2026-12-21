export const CANCELLATION_TIERS = [
  { percentage: 100, when: 'More than 15 days before check-in', refund: '100% refund of the base booking price (only taxes are deducted)' },
  { percentage: 50, when: '7 to 15 days before check-in', refund: '50% refund' },
  { percentage: 30, when: '48 hours to 7 days before check-in', refund: '30% refund' },
  { percentage: 0, when: 'Less than 48 hours before check-in', refund: 'No refund (0%)' },
] as const;

/** Hours left until the check-in day starts (India time). */
export const hoursUntilCheckIn = (checkIn: string, now: Date = new Date()) =>
  (new Date(`${checkIn}T00:00:00+05:30`).getTime() - now.getTime()) / 36e5;

export const refundPercentage = (hoursLeft: number) =>
  hoursLeft > 15 * 24 ? 100 : hoursLeft >= 7 * 24 ? 50 : hoursLeft >= 48 ? 30 : 0;

export interface BookingAmounts { subtotal: number; tax: number; total: number; paid: boolean }

/** Guest refund: 100% returns the price before tax; lower tiers are a share of the full amount paid. */
export const guestRefundAmount = (amounts: BookingAmounts, percentage: number) => {
  if (!amounts.paid) return 0;
  return percentage >= 100 ? amounts.subtotal : Math.round((amounts.total * percentage) / 100);
};

/** Admin refund: the chosen share of the full amount paid. */
export const adminRefundAmount = (amounts: BookingAmounts, percentage: number) =>
  amounts.paid ? Math.round((amounts.total * Math.min(100, Math.max(0, percentage || 0))) / 100) : 0;
