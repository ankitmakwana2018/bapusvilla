import { mealLines, readMealOptions } from '@/lib/mealPricing';
import { MealSelection } from '@/components/property-detail/MealSelection';
import { MealBreakdown } from '@/components/property-detail/MealBreakdown';
import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Calendar, Users, ChevronDown, Plus, Minus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar as CalendarComponent } from '@/components/ui/calendar';
import { format, differenceInDays, addDays } from 'date-fns';
import type { Property, Room } from '@/data/properties';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';
import { stayTotal, type PriceRule } from '@/lib/roomPricing';
import { allocateGuests, extraBedTotal, requiredRooms } from '@/lib/guestPricing';
import { ExtraRoomDialog } from './ExtraRoomDialog';
import { signInPath } from '@/lib/authRedirect';

interface BookingWidgetProps {
  property: Property;
  selectedRoom: Room | null;
  priceRules?: PriceRule[];
}

export const BookingWidget = ({ property, selectedRoom, priceRules = [] }: BookingWidgetProps) => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  
  const initialCheckIn = searchParams.get('checkIn') 
    ? new Date(searchParams.get('checkIn') || '')
    : addDays(new Date(), 1);
  const initialCheckOut = searchParams.get('checkOut') 
    ? new Date(searchParams.get('checkOut') || '')
    : addDays(new Date(), 3);
  const initialGuests = parseInt(searchParams.get('guests') || '2');

  const [checkIn, setCheckIn] = useState<Date | undefined>(initialCheckIn);
  const [checkOut, setCheckOut] = useState<Date | undefined>(initialCheckOut);
  const [selectedMeals, setSelectedMeals] = useState<string[]>([]);
  const [guests, setGuests] = useState(initialGuests);
  const [roomCount, setRoomCount] = useState(1);
  const [pendingGuests, setPendingGuests] = useState<number | null>(null);
  const [isCheckInOpen, setIsCheckInOpen] = useState(false);
  const [isCheckOutOpen, setIsCheckOutOpen] = useState(false);
  const [isGuestsOpen, setIsGuestsOpen] = useState(false);

  useEffect(() => {
    setRoomCount(1);
    setSelectedMeals([]);
    if (selectedRoom && guests > selectedRoom.maxGuests + 1) setPendingGuests(guests);
  }, [selectedRoom?.id]);

  const changeGuests = (count: number) => {
    if (selectedRoom && count > (selectedRoom.maxGuests + 1) * roomCount) {
      setIsGuestsOpen(false);
      setPendingGuests(count);
      return;
    }
    setGuests(count);
    if (selectedRoom) setRoomCount(Math.min(roomCount, requiredRooms(count, selectedRoom.maxGuests)));
  };
  const allocation = selectedRoom ? allocateGuests(guests, selectedRoom.maxGuests, roomCount) : null;
  const nights = checkIn && checkOut ? differenceInDays(checkOut, checkIn) : 0;
  const basePrice = Number(selectedRoom?.price || property.priceFrom);
  // Date-wise prices override the base price night by night.
  const singleRoomSubtotal = selectedRoom && checkIn && checkOut && nights > 0
    ? stayTotal(selectedRoom.id, basePrice, format(checkIn, 'yyyy-MM-dd'), format(checkOut, 'yyyy-MM-dd'), priceRules)
    : basePrice * nights;
  const roomPrice = nights > 0 ? Math.round(singleRoomSubtotal / nights) : basePrice;
  const hasDatePrice = nights > 0 && singleRoomSubtotal !== basePrice * nights;
  const roomSubtotal = singleRoomSubtotal * roomCount;
  const extraCharge = selectedRoom ? extraBedTotal(guests, selectedRoom.maxGuests, roomCount, selectedRoom.extraBedPrice ?? 0, nights) : 0;
  const mealOptions = readMealOptions(selectedRoom?.mealOptions);
  const meals = mealLines(mealOptions, selectedMeals, guests, nights);
  const mealCharge = meals.reduce((sum, line) => sum + line.total, 0);
  const subtotal = roomSubtotal + extraCharge + mealCharge;
  const taxes = Math.round(subtotal * 0.18);
  const total = subtotal + taxes;

  const handleBookNow = () => {
    if (!checkIn || !checkOut) {
      toast.error('Please select check-in and check-out dates');
      return;
    }
    if (!selectedRoom) {
      toast.error('Please select a room type');
      return;
    }
    if (!allocation) {
      setPendingGuests(guests);
      return;
    }
    if (nights <= 0) { toast.error('Check-out must be after check-in'); return; }
    // Navigate to booking confirmation
    const params = new URLSearchParams({
      property: property.slug,
      room: selectedRoom.id,
      checkIn: format(checkIn, 'yyyy-MM-dd'),
      checkOut: format(checkOut, 'yyyy-MM-dd'),
      guests: guests.toString(),
      rooms: roomCount.toString(),
      meals: meals.map(line => line.meal).join(','),
    });
    const bookingPath = `/booking?${params.toString()}`;
    if (!user) {
      // Signed-out guests sign in first and come straight back to this booking.
      toast('Please sign in to continue your booking');
      navigate(signInPath(bookingPath));
      return;
    }
    navigate(bookingPath);
  };

  return (
    <div className="lg:sticky lg:top-28 bg-card rounded-2xl border border-border shadow-elevated p-6 space-y-6">
      {/* Price */}
      <div className="flex items-baseline gap-2">
        <span className="text-3xl font-serif font-semibold text-primary">
          ₹{roomPrice.toLocaleString()}
        </span>
        <span className="text-muted-foreground">/night{hasDatePrice ? ' (avg)' : ''}</span>
      </div>
      {hasDatePrice && (
        <p className="-mt-4 text-xs text-muted-foreground">
          Special price for your dates (regular ₹{basePrice.toLocaleString()}/night)
        </p>
      )}

      {/* Selected Room */}
      {selectedRoom && (
        <div className="p-3 rounded-lg bg-secondary/50 border border-primary/20">
          <p className="text-sm text-muted-foreground">Selected Room</p>
          <p className="font-medium text-foreground">{selectedRoom.name}</p>
        </div>
      )}

      {/* Date Selection */}
      <div className="grid grid-cols-2 gap-3">
        <Popover open={isCheckInOpen} onOpenChange={setIsCheckInOpen}>
          <PopoverTrigger asChild>
            <Button variant="outline" className="h-auto min-h-16 flex flex-col items-start p-3 rounded-xl border border-input hover:border-primary transition-colors text-left">
              <span className="text-xs text-muted-foreground mb-1">Check-in</span>
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-primary" />
                <span className="text-sm font-medium">
                  {checkIn ? format(checkIn, 'MMM dd') : 'Select'}
                </span>
              </div>
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0" align="start">
            <CalendarComponent
              mode="single"
              selected={checkIn}
              onSelect={(date) => {
                setCheckIn(date);
                if (date && checkOut && date >= checkOut) {
                  setCheckOut(addDays(date, 1));
                }
                setIsCheckInOpen(false);
              }}
              disabled={(date) => date < new Date()}
              initialFocus
            />
          </PopoverContent>
        </Popover>

        <Popover open={isCheckOutOpen} onOpenChange={setIsCheckOutOpen}>
          <PopoverTrigger asChild>
            <Button variant="outline" className="h-auto min-h-16 flex flex-col items-start p-3 rounded-xl border border-input hover:border-primary transition-colors text-left">
              <span className="text-xs text-muted-foreground mb-1">Check-out</span>
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-primary" />
                <span className="text-sm font-medium">
                  {checkOut ? format(checkOut, 'MMM dd') : 'Select'}
                </span>
              </div>
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0" align="start">
            <CalendarComponent
              mode="single"
              selected={checkOut}
              onSelect={(date) => {
                setCheckOut(date);
                setIsCheckOutOpen(false);
              }}
              disabled={(date) => date <= (checkIn || new Date())}
              initialFocus
            />
          </PopoverContent>
        </Popover>
      </div>

      {/* Guests */}
      <Popover open={isGuestsOpen} onOpenChange={setIsGuestsOpen}>
        <PopoverTrigger asChild>
          <Button variant="outline" className="w-full flex items-center justify-between p-3 rounded-xl border border-input hover:border-primary transition-colors">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-primary" />
              <span className="text-sm font-medium">{guests} Guest{guests !== 1 ? 's' : ''}</span>
            </div>
            <ChevronDown className="w-4 h-4 text-muted-foreground" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-48" align="start">
          <div className="flex items-center justify-between">
            <span className="text-sm">Guests</span>
            <div className="flex items-center gap-3">
              <Button variant="outline" size="icon"
                aria-label="Remove guest" onClick={() => changeGuests(Math.max(1, guests - 1))}
                className="w-8 h-8 rounded-full border border-input flex items-center justify-center hover:bg-secondary"
              >
                <Minus className="h-4 w-4" />
              </Button>
              <span className="w-6 text-center font-medium">{guests}</span>
              <Button variant="outline" size="icon"
                aria-label="Add guest" onClick={() => changeGuests(guests + 1)}
                className="w-8 h-8 rounded-full border border-input flex items-center justify-center hover:bg-secondary"
              >
                <Plus className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </PopoverContent>
      </Popover>

      {selectedRoom && <div className="text-sm space-y-1">
        <p>{roomCount} room{roomCount !== 1 ? 's' : ''} · {selectedRoom.maxGuests} included guests + 1 extra per room</p>
        <p className="text-muted-foreground">Extra bed: ₹{(selectedRoom.extraBedPrice ?? 0).toLocaleString()}/night</p>
        {roomCount > 1 && allocation?.map((count, i) => <p key={i}>Room {i + 1}: {count} guests{count > selectedRoom.maxGuests ? ' · 1 extra bed' : ''}</p>)}
      </div>}
      <ExtraRoomDialog guests={pendingGuests} capacity={selectedRoom?.maxGuests || 2} totalRooms={selectedRoom?.totalRooms ?? 1}
        onClose={() => { setPendingGuests(null); if (selectedRoom && !allocation) setGuests((selectedRoom.maxGuests + 1) * roomCount); }}
        onConfirm={(count, rooms) => { setGuests(count); setRoomCount(rooms); setPendingGuests(null); }} />

      <MealSelection options={mealOptions} selected={selectedMeals} onChange={setSelectedMeals} />

      {/* Price Breakdown */}
      {nights > 0 && (
        <div className="space-y-3 pt-4 border-t border-border">
          <div className="flex justify-between gap-3 text-sm">
            <span className="text-muted-foreground">
              ₹{roomPrice.toLocaleString()} × {nights} nights × {roomCount} room{roomCount !== 1 ? 's' : ''}
            </span>
            <span className="shrink-0">₹{roomSubtotal.toLocaleString()}</span>
          </div>
          {selectedRoom && guests > selectedRoom.maxGuests * roomCount && <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Extra bed × {nights} nights</span><span>₹{extraCharge.toLocaleString()}</span>
          </div>}
          <MealBreakdown value={meals} />
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Taxes & fees</span>
            <span>₹{taxes.toLocaleString()}</span>
          </div>
          <div className="flex justify-between text-lg font-semibold pt-3 border-t border-border">
            <span>Total</span>
            <span className="text-primary">₹{total.toLocaleString()}</span>
          </div>
        </div>
      )}

      {/* Book Button */}
      <Button 
        onClick={handleBookNow} 
        size="lg" 
        className="w-full text-lg h-14"
        disabled={!selectedRoom}
      >
        {selectedRoom ? 'Book Now' : 'Select a Room'}
      </Button>

      <p className="text-xs text-center text-muted-foreground">
        You won't be charged yet
      </p>
    </div>
  );
};
