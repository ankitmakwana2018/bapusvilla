import { mealLines, readMealOptions } from '@/lib/mealPricing';
import { MealSelection } from '@/components/property-detail/MealSelection';
import { MealBreakdown } from '@/components/property-detail/MealBreakdown';
import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { Button } from '@/components/ui/button';
import { CalendarDays, Users, Check, Minus, Plus, ArrowRight, Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { notifyBooking } from '@/lib/bookingNotifications';
import { format, differenceInDays } from 'date-fns';
import { stayTotal, PriceRule } from '@/lib/roomPricing';
import { allocateGuests, extraBedTotal, requiredRooms } from '@/lib/guestPricing';
import { ExtraRoomDialog } from '@/components/property-detail/ExtraRoomDialog';
import { canEditCancelledBooking, resumedGuestDetails } from '@/lib/resumeBooking';
import { listedMealOptions, listedPrice } from '@/lib/commission';

interface RoomType {
  id: string;
  name: string;
  base_price: number;
  max_occupancy: number;
  extra_bed_price: number;
  meal_options: unknown;
  total_rooms: number;
  image_url: string | null;
  description: string | null;
}

interface Property {
  id: string;
  name: string;
  city: string;
  address: string;
  cover_image: string | null;
  commission_percentage?: number;
}

const Booking = () => {
  const { toast } = useToast();
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const [searchParams] = useSearchParams();
  
  const [selectedMeals, setSelectedMeals] = useState<string[]>((searchParams.get('meals') || '').split(',').filter(Boolean));
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [property, setProperty] = useState<Property | null>(null);
  const [roomTypes, setRoomTypes] = useState<RoomType[]>([]);
  const [selectedRoom, setSelectedRoom] = useState<RoomType | null>(null);
  const [roomCount, setRoomCount] = useState(Math.max(1, parseInt(searchParams.get('rooms') || '1') || 1));
  const [pendingGuests, setPendingGuests] = useState<number | null>(null);
  const [pendingAdults, setPendingAdults] = useState<number | null>(null);
  const [pendingRoom, setPendingRoom] = useState<RoomType | null>(null);
  const [priceRules, setPriceRules] = useState<PriceRule[]>([]);
  
  // Get params from URL
  const propertySlug = searchParams.get('property');
  const roomId = searchParams.get('room');
  const resumeId = searchParams.get('resume');
  const [resumeReady, setResumeReady] = useState(false);
  const initialCheckIn = searchParams.get('checkIn') || '';
  const initialCheckOut = searchParams.get('checkOut') || '';
  const initialGuests = parseInt(searchParams.get('guests') || '2');

  const [formData, setFormData] = useState({
    checkIn: initialCheckIn,
    checkOut: initialCheckOut,
    adults: initialGuests,
    children: 0,
    firstName: '',
    lastName: '',
    email: user?.email || '',
    phone: '',
    specialRequests: '',
  });

  // Redirect if not logged in
  useEffect(() => {
    if (!authLoading && !user) {
      toast({
        title: 'Please sign in',
        description: 'You need to be logged in to make a booking.',
        variant: 'destructive',
      });
      navigate('/auth');
    }
  }, [user, authLoading, navigate, toast]);

  // Fetch property and room data
  useEffect(() => {
    const fetchData = async () => {
      if (!propertySlug) {
        setLoading(false);
        return;
      }
      if (resumeId && !user) return;

      try {
        let savedBooking = null;
        if (resumeId && user) {
          const { data, error } = await supabase.from('bookings').select('*')
            .eq('id', resumeId).eq('user_id', user.id).single();
          if (error) throw error;
          if (!canEditCancelledBooking(data) || data.property_id !== propertySlug) {
            throw new Error('This booking is no longer available to edit.');
          }
          savedBooking = data;
          setFormData(resumedGuestDetails(data));
          setRoomCount(data.room_count);
          setSelectedMeals(data.selected_meals);
        }
        // First try to fetch property by ID (UUID format)
        let propertyData = null;
        let propertyError = null;
        
        // Check if it's a UUID (Supabase ID)
        const isUUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(propertySlug);
        
        if (isUUID) {
          const result = await supabase
            .from('properties')
            .select('id, name, city, address, cover_image, commission_percentage')
            .eq('id', propertySlug)
            .maybeSingle();
          propertyData = result.data;
          propertyError = result.error;
        } else {
          // Fallback: try to match by name (for static properties)
          const result = await supabase
            .from('properties')
            .select('id, name, city, address, cover_image, commission_percentage')
            .ilike('name', propertySlug.replace(/-/g, ' '))
            .maybeSingle();
          propertyData = result.data;
          propertyError = result.error;
        }

        if (propertyError) throw propertyError;
        
        if (propertyData) {
          setProperty(propertyData);
          
          // Fetch room types for this property
          const { data: roomsData, error: roomsError } = await supabase
            .from('room_types')
            .select('*')
            .eq('property_id', propertyData.id);

          if (roomsError) throw roomsError;
          
          // Guests only ever see prices with the property's commission included.
          const commission = Number(propertyData.commission_percentage) || 0;
          const listedRooms = (roomsData || []).map(r => ({
            ...r,
            base_price: listedPrice(r.base_price, commission),
            extra_bed_price: listedPrice(r.extra_bed_price, commission),
            meal_options: listedMealOptions(readMealOptions(r.meal_options), commission),
          }));
          setRoomTypes(listedRooms);
          if (roomsData?.length) {
            const { data: rules } = await supabase
              .from('room_pricing')
              .select('room_type_id, start_date, end_date, price')
              .in('room_type_id', roomsData.map(r => r.id));
            setPriceRules((rules || []).map(rule => ({ ...rule, price: listedPrice(rule.price, commission) })));
          }
          
          // Pre-select room if roomId is provided
          if (roomId || savedBooking) {
            const preSelectedRoom = listedRooms.find(r => r.id === (savedBooking?.room_type_id || roomId));
            if (preSelectedRoom) {
              setSelectedRoom(preSelectedRoom);
              setStep(savedBooking ? 1 : 3);
            }
          }
          if (savedBooking) setResumeReady(true);
        }
      } catch (error) {
        console.error('Error fetching data:', error);
        toast({
          title: 'Error',
          description: error instanceof Error ? error.message : 'Failed to load booking details.',
          variant: 'destructive',
        });
        if (resumeId) navigate('/my-bookings');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [propertySlug, roomId, resumeId, user?.id, toast, navigate]);

  // Update email when user loads
  useEffect(() => {
    if (user?.email && !formData.email) {
      setFormData(prev => ({ ...prev, email: user.email || '' }));
    }
  }, [user]);

  const totalNights = formData.checkIn && formData.checkOut
    ? differenceInDays(new Date(formData.checkOut), new Date(formData.checkIn))
    : 0;

  const roomTotal = (room: RoomType | null) =>
    room ? stayTotal(room.id, room.base_price, formData.checkIn, formData.checkOut, priceRules) : 0;
  const guestCount = formData.adults + formData.children;
  const allocation = selectedRoom ? allocateGuests(guestCount, selectedRoom.max_occupancy, roomCount) : null;
  const roomSubtotal = roomTotal(selectedRoom) * roomCount;
  const extraCharge = selectedRoom ? extraBedTotal(guestCount, selectedRoom.max_occupancy, roomCount, selectedRoom.extra_bed_price, totalNights) : 0;
  const mealOptions = readMealOptions(selectedRoom?.meal_options);
  const meals = mealLines(mealOptions, selectedMeals, guestCount, totalNights);
  const mealCharge = meals.reduce((sum, line) => sum + line.total, 0);
  const subtotal = roomSubtotal + extraCharge + mealCharge;
  const roomPrice = totalNights > 0 ? Math.round(roomTotal(selectedRoom) / totalNights) : selectedRoom?.base_price || 0;
  const taxes = Math.round(subtotal * 0.18);
  const totalPrice = subtotal + taxes;

  const selectRoom = (room: RoomType) => {
    setSelectedRoom(room);
    setSelectedMeals(prev => prev.filter(meal => readMealOptions(room.meal_options)[meal as 'breakfast' | 'lunch' | 'dinner']?.available));
    if (!allocateGuests(guestCount, room.max_occupancy, roomCount) || roomCount > room.total_rooms) {
      setPendingRoom(room);
      setPendingAdults(formData.adults);
      setPendingGuests(guestCount);
    }
  };
  const changeGuestCounts = (adults: number, children: number) => {
    if (selectedRoom && adults + children > (selectedRoom.max_occupancy + 1) * roomCount) {
      setPendingRoom(selectedRoom);
      setPendingAdults(adults);
      setPendingGuests(adults + children);
      return;
    }
    setFormData(prev => ({ ...prev, adults, children }));
    if (selectedRoom) setRoomCount(Math.min(roomCount, requiredRooms(adults + children, selectedRoom.max_occupancy)));
  };
  const validateRooms = () => {
    if (selectedRoom && (!allocation || roomCount > selectedRoom.total_rooms)) {
      setPendingRoom(selectedRoom);
      setPendingAdults(formData.adults);
      setPendingGuests(guestCount);
      return false;
    }
    return true;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!user || !property || !selectedRoom) {
      toast({
        title: 'Error',
        description: 'Missing required booking information.',
        variant: 'destructive',
      });
      return;
    }

    if (!validateRooms()) return;
    if (totalNights <= 0 || formData.checkIn < format(new Date(), 'yyyy-MM-dd')) { toast({ title: 'Please select valid dates', variant: 'destructive' }); setStep(1); return; }
    if (resumeId && !resumeReady) return;
    setSubmitting(true);

    try {
      const bookingInput = {
        user_id: user.id,
        property_id: property.id,
        room_type_id: selectedRoom.id,
        check_in: formData.checkIn,
        check_out: formData.checkOut,
        guests_count: guestCount,
        room_count: roomCount,
        extra_bed_total: extraCharge,
        selected_meals: meals.map(line => line.meal),
        guest_name: `${formData.firstName} ${formData.lastName}`,
        guest_email: formData.email,
        guest_phone: formData.phone || null,
        special_requests: formData.specialRequests || null,
        total_amount: totalPrice,
        status: 'pending',
      };
      const { data: saved, error } = resumeId
        ? await supabase.rpc('edit_and_resume_my_booking', {
            _booking_id: resumeId,
            _room_type_id: selectedRoom.id,
            _check_in: formData.checkIn,
            _check_out: formData.checkOut,
            _guests_count: guestCount,
            _room_count: roomCount,
            _selected_meals: bookingInput.selected_meals,
            _guest_name: bookingInput.guest_name,
            _guest_email: formData.email,
            _guest_phone: formData.phone,
            _special_requests: formData.specialRequests,
          })
        : await supabase.from('bookings').insert(bookingInput).select('id').single();

      if (error) throw error;

      // Email the guest (and admin) that the booking request was received.
      const savedId = resumeId || (saved as { id?: string } | null)?.id;
      if (savedId) void notifyBooking(savedId, 'booking_created');

      toast({
        title: resumeId ? 'Booking Reconfirmed!' : 'Booking Submitted!',
        description: "Your booking request has been submitted. We'll confirm it shortly.",
      });
      
      navigate('/my-bookings');
    } catch (error: any) {
      console.error('Booking error:', error);
      toast({
        title: 'Booking Failed',
        description: error.message || 'Failed to submit booking. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setSubmitting(false);
    }
  };

  if (authLoading || loading) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main className="pt-24 pb-16 flex items-center justify-center min-h-[60vh]">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </main>
        <Footer />
      </div>
    );
  }

  if (!property) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main className="pt-24 pb-16">
          <div className="container mx-auto px-4 text-center py-20">
            <h1 className="heading-section text-foreground mb-4">Property Not Found</h1>
            <p className="text-muted-foreground mb-8">Please select a property to book.</p>
            <Button onClick={() => navigate('/properties')}>Browse Properties</Button>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Header />
      
      <main className="pt-24 pb-16">
        <div className="container mx-auto px-4">
          {/* Page Header */}
          <div className="text-center py-12">
            <span className="text-label text-primary mb-4 block">{resumeId ? 'Edit Your Booking' : 'Reserve Your Stay'}</span>
            <h1 className="heading-section text-foreground mb-2">
              {property.name}
            </h1>
            <p className="text-muted-foreground">{property.city}</p>
          </div>

          {/* Progress Steps */}
          <div className="max-w-3xl mx-auto mb-12">
            <div className="flex items-center justify-between">
              {['Dates & Guests', 'Select Room', 'Your Details'].map((label, index) => (
                <div key={label} className="flex items-center flex-1">
                  <div className="flex flex-col items-center">
                    <div
                      className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-medium transition-colors ${
                        step > index + 1
                          ? 'bg-primary text-primary-foreground'
                          : step === index + 1
                          ? 'bg-primary text-primary-foreground'
                          : 'bg-secondary text-secondary-foreground'
                      }`}
                    >
                      {step > index + 1 ? <Check className="w-5 h-5" /> : index + 1}
                    </div>
                    <span className="text-xs mt-2 text-muted-foreground hidden sm:block">{label}</span>
                  </div>
                  {index < 2 && (
                    <div
                      className={`flex-1 h-0.5 mx-2 transition-colors ${
                        step > index + 1 ? 'bg-primary' : 'bg-secondary'
                      }`}
                    />
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="max-w-4xl mx-auto">
            {/* Step 1: Dates & Guests */}
            {step === 1 && (
              <div className="bg-card rounded-2xl p-8 shadow-soft animate-fade-in-up">
                <h2 className="heading-card text-foreground mb-8">When are you visiting?</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
                  <div>
                    <label className="text-label text-muted-foreground mb-2 block">Check In</label>
                    <div className="relative">
                      <CalendarDays className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                      <input
                        type="date"
                        aria-label="Check In"
                        value={formData.checkIn}
                        onChange={(e) => setFormData({ ...formData, checkIn: e.target.value })}
                        min={new Date().toISOString().split('T')[0]}
                        className="w-full h-12 pl-11 pr-4 rounded-lg bg-background border border-input focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all outline-none"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="text-label text-muted-foreground mb-2 block">Check Out</label>
                    <div className="relative">
                      <CalendarDays className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                      <input
                        type="date"
                        aria-label="Check Out"
                        value={formData.checkOut}
                        onChange={(e) => setFormData({ ...formData, checkOut: e.target.value })}
                        min={formData.checkIn || new Date().toISOString().split('T')[0]}
                        className="w-full h-12 pl-11 pr-4 rounded-lg bg-background border border-input focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all outline-none"
                      />
                    </div>
                  </div>
                </div>

                <h3 className="font-medium text-foreground mb-4">Number of Guests</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
                  <div className="flex items-center justify-between p-4 rounded-lg bg-secondary/50">
                    <div>
                      <p className="font-medium text-foreground">Adults</p>
                      <p className="text-sm text-muted-foreground">Ages 13+</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <Button variant="outline" size="icon"
                        type="button"
                        aria-label="Remove adult" onClick={() => changeGuestCounts(Math.max(1, formData.adults - 1), formData.children)}
                        className="w-8 h-8 rounded-full bg-background border border-input flex items-center justify-center hover:border-primary transition-colors"
                      >
                        <Minus className="w-4 h-4" />
                      </Button>
                      <span className="w-8 text-center font-medium">{formData.adults}</span>
                      <Button variant="outline" size="icon"
                        type="button"
                        aria-label="Add adult" onClick={() => changeGuestCounts(formData.adults + 1, formData.children)}
                        className="w-8 h-8 rounded-full bg-background border border-input flex items-center justify-center hover:border-primary transition-colors"
                      >
                        <Plus className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                  <div className="flex items-center justify-between p-4 rounded-lg bg-secondary/50">
                    <div>
                      <p className="font-medium text-foreground">Children</p>
                      <p className="text-sm text-muted-foreground">Ages 2-12</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <Button variant="outline" size="icon"
                        type="button"
                        aria-label="Remove child" onClick={() => changeGuestCounts(formData.adults, Math.max(0, formData.children - 1))}
                        className="w-8 h-8 rounded-full bg-background border border-input flex items-center justify-center hover:border-primary transition-colors"
                      >
                        <Minus className="w-4 h-4" />
                      </Button>
                      <span className="w-8 text-center font-medium">{formData.children}</span>
                      <Button variant="outline" size="icon"
                        type="button"
                        aria-label="Add child" onClick={() => changeGuestCounts(formData.adults, formData.children + 1)}
                        className="w-8 h-8 rounded-full bg-background border border-input flex items-center justify-center hover:border-primary transition-colors"
                      >
                        <Plus className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </div>

                <Button
                  variant="default"
                  size="lg"
                  className="w-full"
                  onClick={() => setStep(2)}
                  disabled={!formData.checkIn || !formData.checkOut || totalNights <= 0}
                >
                  Continue
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </div>
            )}

            {/* Step 2: Select Room */}
            {step === 2 && (
              <div className="space-y-6 animate-fade-in-up">
                <div className="flex items-center justify-between">
                  <h2 className="heading-card text-foreground">Choose Your Room</h2>
                  <button
                    onClick={() => setStep(1)}
                    className="text-sm text-primary hover:underline"
                  >
                    Change dates
                  </button>
                </div>

                <div className="text-sm text-muted-foreground mb-4">
                  {totalNights} night{totalNights !== 1 ? 's' : ''} • {formData.adults} adult{formData.adults !== 1 ? 's' : ''}
                  {formData.children > 0 && `, ${formData.children} child${formData.children !== 1 ? 'ren' : ''}`}
                </div>

                {roomTypes.length === 0 ? (
                  <div className="bg-card rounded-2xl p-8 text-center">
                    <p className="text-muted-foreground">No rooms available for this property.</p>
                  </div>
                ) : (
                  <div className="grid gap-6">
                    {roomTypes.map((room) => (
                      <div
                        key={room.id}
                        onClick={() => selectRoom(room)}
                        className={`flex flex-col md:flex-row bg-card rounded-2xl overflow-hidden shadow-soft cursor-pointer transition-all hover-lift ${
                          selectedRoom?.id === room.id ? 'ring-2 ring-primary' : ''
                        }`}
                      >
                        <div className="md:w-1/3 aspect-video md:aspect-auto">
                          <img 
                            src={room.image_url || '/placeholder.svg'} 
                            alt={room.name} 
                            className="w-full h-full object-cover" 
                          />
                        </div>
                        <div className="flex-1 p-6 flex flex-col justify-between">
                          <div>
                            <h3 className="heading-card text-foreground mb-2">{room.name}</h3>
                            <p className="text-sm text-muted-foreground">
                              {room.max_occupancy} guests + 1 extra (₹{room.extra_bed_price.toLocaleString()}/night)
                            </p>
                            {room.description && (
                              <p className="text-sm text-muted-foreground mt-2 line-clamp-2">
                                {room.description}
                              </p>
                            )}
                          </div>
                          <div className="flex items-center justify-between mt-4">
                            <div>
                              <span className="text-2xl font-serif font-semibold text-primary">
                                ₹{(roomTotal(room) * roomCount + extraBedTotal(guestCount, room.max_occupancy, roomCount, room.extra_bed_price, totalNights)).toLocaleString()}
                              </span>
                              <span className="text-sm text-muted-foreground"> total</span>
                            </div>
                            <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center ${
                              selectedRoom?.id === room.id
                                ? 'bg-primary border-primary'
                                : 'border-muted-foreground'
                            }`}>
                              {selectedRoom?.id === room.id && <Check className="w-4 h-4 text-primary-foreground" />}
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <Button
                  variant="default"
                  size="lg"
                  className="w-full"
                  onClick={() => { if (validateRooms()) setStep(3); }}
                  disabled={!selectedRoom}
                >
                  Continue
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </div>
            )}

            {/* Step 3: Guest Details */}
            {step === 3 && (
              <form onSubmit={handleSubmit} className="space-y-8 animate-fade-in-up">
                <div className="bg-card rounded-2xl p-8 shadow-soft">
                  <h2 className="heading-card text-foreground mb-8">Your Details</h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label className="text-label text-muted-foreground mb-2 block">First Name *</label>
                      <input
                        type="text"
                        aria-label="First Name"
                        required
                        value={formData.firstName}
                        onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                        className="w-full h-12 px-4 rounded-lg bg-background border border-input focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-label text-muted-foreground mb-2 block">Last Name *</label>
                      <input
                        type="text"
                        aria-label="Last Name"
                        value={formData.lastName}
                        onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                        className="w-full h-12 px-4 rounded-lg bg-background border border-input focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-label text-muted-foreground mb-2 block">Email *</label>
                      <input
                        type="email"
                        aria-label="Email"
                        required
                        value={formData.email}
                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        className="w-full h-12 px-4 rounded-lg bg-background border border-input focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-label text-muted-foreground mb-2 block">Phone *</label>
                      <input
                        type="tel"
                        aria-label="Phone"
                        required
                        value={formData.phone}
                        onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                        className="w-full h-12 px-4 rounded-lg bg-background border border-input focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all outline-none"
                      />
                    </div>
                  </div>
                  <div className="mt-6">
                    <label className="text-label text-muted-foreground mb-2 block">Special Requests</label>
                    <textarea
                      aria-label="Special Requests"
                      value={formData.specialRequests}
                      onChange={(e) => setFormData({ ...formData, specialRequests: e.target.value })}
                      rows={4}
                      className="w-full px-4 py-3 rounded-lg bg-background border border-input focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all outline-none resize-none"
                      placeholder="Airport pickup, dietary requirements, celebration arrangements..."
                    />
                  </div>
                </div>

                <MealSelection options={mealOptions} selected={selectedMeals} onChange={setSelectedMeals} />

                {/* Booking Summary */}
                <div className="bg-secondary/30 rounded-2xl p-8">
                  <h3 className="heading-card text-foreground mb-6">Booking Summary</h3>
                  <div className="space-y-4 mb-6">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Property</span>
                      <span className="text-foreground font-medium">{property.name}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Room</span>
                      <span className="text-foreground">{selectedRoom?.name} × {roomCount}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Price per night</span>
                      <span className="text-foreground">₹{roomPrice.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Dates</span>
                      <span className="text-foreground">
                        {formData.checkIn} — {formData.checkOut}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Guests</span>
                      <span className="text-foreground">
                        {formData.adults + formData.children} guests
                      </span>
                    </div>
                    {allocation?.map((count, i) => <div key={i} className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Room {i + 1}</span><span>{count} guests{selectedRoom && count > selectedRoom.max_occupancy ? ' · 1 extra bed' : ''}</span>
                    </div>)}
                    <div className="flex justify-between"><span className="text-muted-foreground">Rooms ({roomCount} × {totalNights} nights)</span><span>₹{roomSubtotal.toLocaleString()}</span></div>
                    {selectedRoom && guestCount > selectedRoom.max_occupancy * roomCount && <div className="flex justify-between"><span className="text-muted-foreground">Extra bed × {totalNights} nights</span><span>₹{extraCharge.toLocaleString()}</span></div>}
                    <MealBreakdown value={meals} />
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Subtotal ({totalNights} nights)</span>
                      <span className="text-foreground">₹{subtotal.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Taxes & Fees (18%)</span>
                      <span className="text-foreground">₹{taxes.toLocaleString()}</span>
                    </div>
                    <div className="border-t border-border pt-4 flex justify-between">
                      <span className="font-medium text-foreground">Total</span>
                      <span className="text-2xl font-serif font-semibold text-primary">
                        ₹{totalPrice.toLocaleString()}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex gap-4">
                  <Button 
                    type="button"
                    variant="outline" 
                    size="lg" 
                    onClick={() => setStep(2)} 
                    className="flex-1"
                  >
                    Back
                  </Button>
                  <Button 
                    type="submit" 
                    variant="default" 
                    size="lg" 
                    className="flex-1"
                    disabled={submitting}
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Submitting...
                      </>
                    ) : (
                      resumeId ? 'Reconfirm Booking' : 'Confirm Booking'
                    )}
                  </Button>
                </div>
              </form>
            )}
          </div>
        </div>
      </main>

      <ExtraRoomDialog guests={pendingGuests} capacity={(pendingRoom || selectedRoom)?.max_occupancy || 2} totalRooms={(pendingRoom || selectedRoom)?.total_rooms || 1}
        onClose={() => { setPendingGuests(null); setPendingRoom(null); setPendingAdults(null); if (!allocation) setStep(1); }}
        onConfirm={(count, rooms) => { setRoomCount(rooms); setFormData(prev => ({ ...prev, adults: pendingAdults ?? count, children: count - (pendingAdults ?? count) })); setPendingGuests(null); setPendingRoom(null); setPendingAdults(null); }} />
      <Footer />
    </div>
  );
};

export default Booking;
