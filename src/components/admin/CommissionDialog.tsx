import { useEffect, useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { supabase } from '@/integrations/supabase/client';
import { commissionAmount, listedPrice } from '@/lib/commission';

export interface CommissionProperty { id: string; name: string; is_published: boolean; commission_percentage: number }

interface Props {
  property: CommissionProperty | null;
  busy: boolean;
  onClose: () => void;
  onSave: (commissionPercentage: number) => void;
}

const money = (value: number) => `₹${Number(value).toLocaleString('en-IN')}`;

export const CommissionDialog = ({ property, busy, onClose, onSave }: Props) => {
  const [percentage, setPercentage] = useState('0');
  const [rooms, setRooms] = useState<{ id: string; name: string; base_price: number }[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!property) return;
    setPercentage(String(property.commission_percentage ?? 0));
    setRooms([]);
    setLoading(true);
    supabase.from('room_types').select('id, name, base_price').eq('property_id', property.id).order('created_at')
      .then(({ data }) => { setRooms(data || []); setLoading(false); });
  }, [property?.id]);
  if (!property) return null;

  const value = Number(percentage);
  const valid = percentage.trim() !== '' && Number.isFinite(value) && value >= 0 && value <= 100;
  const rate = valid ? value : 0;

  return (
    <Dialog open onOpenChange={open => !open && !busy && onClose()}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>{property.is_published ? 'Commission' : 'Review & Approve'} — {property.name}</DialogTitle>
          <DialogDescription>
            Guests see the final listed price. The owner's base price and the commission are shown only to admins.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-2">
          <Label htmlFor="commission-percentage">Commission Percentage (%)</Label>
          <Input
            id="commission-percentage"
            type="number"
            min={0}
            max={100}
            step="any"
            value={percentage}
            disabled={busy}
            onChange={e => setPercentage(e.target.value)}
          />
          {!valid && <p className="text-xs text-destructive">Enter a percentage from 0 to 100.</p>}
          <p className="text-xs text-muted-foreground">The same percentage is added to date-wise prices, extra beds and meals.</p>
        </div>

        <div className="rounded-lg border overflow-hidden text-sm">
          <div className="grid grid-cols-4 gap-2 bg-secondary/40 px-3 py-2 font-medium">
            <span>Room</span>
            <span className="text-right">Owner's Base Price</span>
            <span className="text-right">Commission Amount</span>
            <span className="text-right">Final Listed Price</span>
          </div>
          {loading ? (
            <p className="px-3 py-3 text-muted-foreground">Loading rooms...</p>
          ) : rooms.length === 0 ? (
            <p className="px-3 py-3 text-muted-foreground">This property has no rooms yet.</p>
          ) : rooms.map(room => (
            <div key={room.id} className="grid grid-cols-4 gap-2 px-3 py-2 border-t" data-testid="commission-row">
              <span>{room.name}</span>
              <span className="text-right">{money(room.base_price)}</span>
              <span className="text-right">{money(commissionAmount(room.base_price, rate))}</span>
              <span className="text-right font-semibold">{money(listedPrice(room.base_price, rate))}</span>
            </div>
          ))}
        </div>

        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={onClose} disabled={busy}>Cancel</Button>
          <Button onClick={() => onSave(value)} disabled={!valid || busy}>
            {busy ? 'Saving...' : property.is_published ? 'Save Commission' : 'Approve & Publish'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
