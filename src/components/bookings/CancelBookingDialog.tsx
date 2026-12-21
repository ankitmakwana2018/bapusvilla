import { useEffect, useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { CheckCircle2 } from 'lucide-react';
import { refundStatusLabel } from '@/lib/bookingNotifications';
import { CANCELLATION_TIERS, guestRefundAmount, hoursUntilCheckIn, refundPercentage } from '@/lib/cancellationPolicy';

export interface CancellableBooking {
  id: string;
  property_name: string;
  check_in: string;
  subtotal_amount: number;
  tax_amount: number;
  total_amount: number;
  payment_status: string;
}

export interface RefundSummary { refund_percentage: number; refund_amount: number; paid: boolean; refund_status?: string | null }

interface Props {
  booking: CancellableBooking | null;
  open: boolean;
  busy: boolean;
  result: RefundSummary | null;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
}

const money = (value: number) => `₹${Number(value).toLocaleString('en-IN')}`;

export const CancelBookingDialog = ({ booking, open, busy, result, onOpenChange, onConfirm }: Props) => {
  const [agreed, setAgreed] = useState(false);
  useEffect(() => { if (open) setAgreed(false); }, [open, booking?.id]);
  if (!booking) return null;

  const paid = booking.payment_status === 'paid';
  const percentage = refundPercentage(hoursUntilCheckIn(booking.check_in));
  const refund = guestRefundAmount(
    { subtotal: booking.subtotal_amount, tax: booking.tax_amount, total: booking.total_amount, paid },
    percentage,
  );

  if (result) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-primary" />
              Booking Cancelled
            </DialogTitle>
            <DialogDescription>
              Your booking at <span className="font-semibold">{booking.property_name}</span> has been cancelled.
            </DialogDescription>
          </DialogHeader>
          <div className="rounded-lg bg-secondary/40 p-4 text-sm space-y-2">
            {result.paid ? (
              <>
                <div className="flex justify-between"><span>Amount paid</span><span>{money(booking.total_amount)}</span></div>
                <div className="flex justify-between"><span>Refund rate</span><span>{result.refund_percentage}%</span></div>
                <div className="flex justify-between font-semibold text-base border-t pt-2">
                  <span>Refund amount</span><span>{money(result.refund_amount)}</span>
                </div>
                {result.refund_amount > 0 && refundStatusLabel(result.refund_status, 'guest') && (
                  <p className="text-muted-foreground">{refundStatusLabel(result.refund_status, 'guest')}.</p>
                )}
              </>
            ) : (
              <p>No payment was made for this booking, so there is nothing to refund.</p>
            )}
          </div>
          <DialogFooter>
            <Button onClick={() => onOpenChange(false)}>Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={open} onOpenChange={next => !busy && onOpenChange(next)}>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Cancel Booking</DialogTitle>
          <DialogDescription>
            Please review the Cancellation &amp; Refund Policy before cancelling your booking at{' '}
            <span className="font-semibold">{booking.property_name}</span>.
          </DialogDescription>
        </DialogHeader>

        <div>
          <h3 className="text-sm font-semibold mb-2">Cancellation &amp; Refund Policy</h3>
          <ul className="space-y-2 text-sm">
            {CANCELLATION_TIERS.map(tier => (
              <li
                key={tier.percentage}
                className={`rounded-md border px-3 py-2 ${tier.percentage === percentage ? 'border-primary bg-primary/5' : 'border-border'}`}
              >
                <span className="font-medium">{tier.when}:</span> {tier.refund}
                {tier.percentage === percentage && <span className="block text-xs text-primary mt-1">Applies to your booking now</span>}
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-lg bg-secondary/40 p-4 text-sm space-y-2">
          <h3 className="font-semibold">Your refund</h3>
          <div className="flex justify-between"><span>Base price</span><span>{money(booking.subtotal_amount)}</span></div>
          <div className="flex justify-between"><span>Taxes</span><span>{money(booking.tax_amount)}</span></div>
          <div className="flex justify-between"><span>{paid ? 'Amount paid' : 'Booking amount (not paid yet)'}</span><span>{money(booking.total_amount)}</span></div>
          {paid ? (
            <>
              <div className="flex justify-between"><span>Refund rate</span><span>{percentage}%</span></div>
              {percentage >= 100
                ? <div className="flex justify-between"><span>Tax deducted</span><span>− {money(booking.tax_amount)}</span></div>
                : <div className="flex justify-between"><span>Amount not refunded</span><span>− {money(booking.total_amount - refund)}</span></div>}
              <div className="flex justify-between font-semibold text-base border-t pt-2">
                <span>Final refund</span><span>{money(refund)}</span>
              </div>
            </>
          ) : (
            <p className="text-muted-foreground border-t pt-2">You have not paid for this booking, so there is nothing to refund.</p>
          )}
        </div>

        <div className="flex items-start gap-2">
          <Checkbox id="agree-cancellation" checked={agreed} onCheckedChange={value => setAgreed(value === true)} className="mt-0.5" />
          <Label htmlFor="agree-cancellation" className="text-sm leading-snug">I agree to the cancellation policy</Label>
        </div>

        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={busy}>Keep Booking</Button>
          <Button variant="destructive" onClick={onConfirm} disabled={!agreed || busy}>
            {busy ? 'Cancelling...' : 'Confirm Cancellation'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
