import { useEffect, useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { priceAfterDiscount } from '@/lib/bookingDiscount';

export interface ConfirmableBooking {
  id: string;
  guest_name: string;
  property_name: string;
  owner_amount: number;
  commission_percentage: number;
  commission_amount: number;
  subtotal_amount: number;
  tax_amount: number;
  total_amount: number;
  payment_status: string;
}

interface Props {
  booking: ConfirmableBooking | null;
  busy: boolean;
  onClose: () => void;
  onConfirm: (finalPrice: number, discountReason: string) => void;
}

const money = (value: number) => `${value < 0 ? '−' : ''}₹${Math.abs(Number(value)).toLocaleString('en-IN')}`;

/** Admin confirmation: shows the full price breakdown and lets the admin lower the final price. */
export const AdminConfirmBookingDialog = ({ booking, busy, onClose, onConfirm }: Props) => {
  const [price, setPrice] = useState('');
  const [reason, setReason] = useState('');
  useEffect(() => {
    if (booking) { setPrice(String(booking.total_amount)); setReason(''); }
  }, [booking?.id]);
  if (!booking) return null;

  const paid = booking.payment_status === 'paid';
  const value = Number(price);
  const preview = priceAfterDiscount({
    total: booking.total_amount, subtotal: booking.subtotal_amount, tax: booking.tax_amount,
    ownerAmount: booking.owner_amount, commission: booking.commission_amount,
  }, value);
  const valid = price.trim() !== '' && preview.valid;
  const discounted = valid && preview.discount > 0;

  return (
    <Dialog open onOpenChange={open => !open && !busy && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Confirm Booking</DialogTitle>
          <DialogDescription>
            Confirm {booking.guest_name}'s booking at <span className="font-semibold">{booking.property_name}</span>.
            You can lower the final price to give a discount.
          </DialogDescription>
        </DialogHeader>

        <div className="rounded-lg bg-secondary/40 p-4 text-sm space-y-2">
          <div className="flex justify-between"><span>Owner's base price</span><span>{money(booking.owner_amount)}</span></div>
          <div className="flex justify-between"><span>Admin commission ({booking.commission_percentage}%)</span><span>{money(booking.commission_amount)}</span></div>
          <div className="flex justify-between"><span>Taxes</span><span>{money(booking.tax_amount)}</span></div>
          <div className="flex justify-between font-medium border-t pt-2"><span>Current final price</span><span>{money(booking.total_amount)}</span></div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="admin-final-price">Final Price / Discounted Price (₹)</Label>
          <Input id="admin-final-price" type="number" min={1} max={booking.total_amount} step={1} value={price}
            disabled={paid || busy} onChange={e => setPrice(e.target.value)} />
          {paid
            ? <p className="text-xs text-muted-foreground">This booking is already paid, so its price cannot be changed.</p>
            : !valid
              ? <p className="text-xs text-destructive">Enter a whole amount from ₹1 to {money(booking.total_amount)}.</p>
              : <p className="text-xs text-muted-foreground">Includes taxes. The guest pays exactly this amount.</p>}
        </div>

        {discounted && (
          <>
            <div className="rounded-lg border p-4 text-sm space-y-2">
              <div className="flex justify-between font-medium"><span>Discount</span><span>−{money(preview.discount)}</span></div>
              <div className="flex justify-between"><span>Taxes after discount</span><span>{money(preview.tax)}</span></div>
              <div className="flex justify-between"><span>Your commission after discount</span><span>{money(preview.commission)}</span></div>
              <p className="text-xs text-muted-foreground">
                The discount comes out of your commission; the owner's base price stays {money(booking.owner_amount)}.
                {preview.commission < 0 && ' This discount is larger than your commission, so you cover the difference.'}
              </p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="admin-discount-reason">Discount Reason (optional)</Label>
              <Input id="admin-discount-reason" maxLength={300} value={reason} disabled={busy}
                placeholder="e.g. Returning guest" onChange={e => setReason(e.target.value)} />
            </div>
          </>
        )}

        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={onClose} disabled={busy}>Back</Button>
          <Button onClick={() => onConfirm(value, discounted ? reason.trim() : '')} disabled={!valid || busy}>
            {busy ? 'Confirming...' : 'Confirm Booking'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
