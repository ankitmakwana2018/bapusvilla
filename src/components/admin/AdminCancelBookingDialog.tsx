import { useEffect, useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { adminRefundAmount, hoursUntilCheckIn, refundPercentage } from '@/lib/cancellationPolicy';

export interface AdminCancellableBooking {
  id: string;
  guest_name: string;
  property_name: string;
  check_in: string;
  subtotal_amount: number;
  tax_amount: number;
  total_amount: number;
  payment_status: string;
}

interface Props {
  booking: AdminCancellableBooking | null;
  busy: boolean;
  onClose: () => void;
  onConfirm: (refundPercentage: number) => void;
}

const money = (value: number) => `₹${Number(value).toLocaleString('en-IN')}`;

export const AdminCancelBookingDialog = ({ booking, busy, onClose, onConfirm }: Props) => {
  const [percentage, setPercentage] = useState('0');
  const paid = booking?.payment_status === 'paid';
  const policyPercentage = booking ? refundPercentage(hoursUntilCheckIn(booking.check_in)) : 0;
  useEffect(() => {
    if (booking) setPercentage(String(booking.payment_status === 'paid' ? policyPercentage : 0));
  }, [booking?.id]);
  if (!booking) return null;

  const value = Number(percentage);
  const valid = percentage.trim() !== '' && Number.isFinite(value) && value >= 0 && value <= 100;
  const refund = adminRefundAmount(
    { subtotal: booking.subtotal_amount, tax: booking.tax_amount, total: booking.total_amount, paid },
    valid ? value : 0,
  );

  return (
    <Dialog open onOpenChange={open => !open && !busy && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Cancel Booking</DialogTitle>
          <DialogDescription>
            Cancel {booking.guest_name}'s booking at <span className="font-semibold">{booking.property_name}</span> and
            choose how much to refund.
          </DialogDescription>
        </DialogHeader>

        <div className="rounded-lg bg-secondary/40 p-4 text-sm space-y-2">
          <div className="flex justify-between"><span>Base price</span><span>{money(booking.subtotal_amount)}</span></div>
          <div className="flex justify-between"><span>Taxes</span><span>{money(booking.tax_amount)}</span></div>
          <div className="flex justify-between font-medium"><span>{paid ? 'Amount paid' : 'Booking amount (not paid)'}</span><span>{money(booking.total_amount)}</span></div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="admin-refund-percentage">Refund Percentage (%)</Label>
          <Input
            id="admin-refund-percentage"
            type="number"
            min={0}
            max={100}
            step="any"
            value={percentage}
            disabled={!paid || busy}
            onChange={e => setPercentage(e.target.value)}
          />
          <p className="text-xs text-muted-foreground">
            {paid
              ? `Taken from the full amount paid. The guest policy would give ${policyPercentage}% today.`
              : 'This booking has not been paid, so there is nothing to refund.'}
          </p>
          {!valid && <p className="text-xs text-destructive">Enter a percentage from 0 to 100.</p>}
        </div>

        <div className="flex justify-between font-semibold text-base border-t pt-3">
          <span>Refund amount</span><span>{money(refund)}</span>
        </div>

        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={onClose} disabled={busy}>Keep Booking</Button>
          <Button variant="destructive" onClick={() => onConfirm(value)} disabled={!valid || busy}>
            {busy ? 'Cancelling...' : 'Cancel Booking'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
