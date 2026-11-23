import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { allocateGuests, requiredRooms } from '@/lib/guestPricing';

interface Props {
  guests: number | null;
  capacity: number;
  totalRooms: number;
  onClose: () => void;
  onConfirm: (guests: number, rooms: number) => void;
}

export const ExtraRoomDialog = ({ guests, capacity, totalRooms, onClose, onConfirm }: Props) => {
  const rooms = requiredRooms(guests || 1, capacity);
  const allocation = allocateGuests(guests || 1, capacity, rooms);
  const available = rooms <= totalRooms;
  return (
    <Dialog open={guests !== null} onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Another room is needed</DialogTitle>
          <DialogDescription>
            Each room includes {capacity} guests and allows only 1 extra guest with an extra bed.
            {available ? ` Your ${guests} guests need ${rooms} rooms.` : ` This room type has only ${totalRooms} rooms. Please choose a larger room type or contact the property.`}
          </DialogDescription>
        </DialogHeader>
        {available && allocation && <ul className="space-y-2 text-sm">
          {allocation.map((count, i) => <li key={i} className="flex justify-between border-b border-border pb-2">
            <span>Room {i + 1}</span><span>{count} guests{count > capacity ? ' (1 extra bed)' : ''}</span>
          </li>)}
        </ul>}
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Keep current guests</Button>
          {available && guests !== null && <Button onClick={() => onConfirm(guests, rooms)}>Add rooms & split guests</Button>}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};