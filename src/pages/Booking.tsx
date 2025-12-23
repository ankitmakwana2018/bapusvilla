import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { Button } from '@/components/ui/button';
import { CalendarDays, Users, ChevronDown, Check, Minus, Plus, ArrowRight } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import roomDeluxe from '@/assets/room-deluxe.jpg';
import roomSuite from '@/assets/room-suite.jpg';
import roomFamily from '@/assets/room-family.jpg';

const rooms = [
  { id: 1, name: 'Deluxe Room', image: roomDeluxe, price: 8500, maxGuests: 2 },
  { id: 2, name: 'Pool Suite', image: roomSuite, price: 15000, maxGuests: 4 },
  { id: 3, name: 'Family Villa', image: roomFamily, price: 25000, maxGuests: 8 },
];

const Booking = () => {
  const { toast } = useToast();
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState({
    checkIn: '',
    checkOut: '',
    adults: 2,
    children: 0,
    selectedRoom: null as number | null,
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    specialRequests: '',
  });

  const totalNights = formData.checkIn && formData.checkOut
    ? Math.ceil((new Date(formData.checkOut).getTime() - new Date(formData.checkIn).getTime()) / (1000 * 60 * 60 * 24))
    : 0;

  const selectedRoomData = rooms.find((r) => r.id === formData.selectedRoom);
  const totalPrice = selectedRoomData ? selectedRoomData.price * totalNights : 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    toast({
      title: 'Booking Request Submitted!',
      description: "We'll confirm your reservation within 2 hours. Check your email for details.",
    });
  };

  return (
    <div className="min-h-screen bg-background">
      <Header />
      
      <main className="pt-24 pb-16">
        <div className="container mx-auto px-4">
          {/* Page Header */}
          <div className="text-center py-12">
            <span className="text-label text-primary mb-4 block">Reserve Your Stay</span>
            <h1 className="heading-section text-foreground mb-6">
              Book Your Dream Villa
            </h1>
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
                      <button
                        onClick={() => setFormData({ ...formData, adults: Math.max(1, formData.adults - 1) })}
                        className="w-8 h-8 rounded-full bg-background border border-input flex items-center justify-center hover:border-primary transition-colors"
                      >
                        <Minus className="w-4 h-4" />
                      </button>
                      <span className="w-8 text-center font-medium">{formData.adults}</span>
                      <button
                        onClick={() => setFormData({ ...formData, adults: Math.min(12, formData.adults + 1) })}
                        className="w-8 h-8 rounded-full bg-background border border-input flex items-center justify-center hover:border-primary transition-colors"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                  <div className="flex items-center justify-between p-4 rounded-lg bg-secondary/50">
                    <div>
                      <p className="font-medium text-foreground">Children</p>
                      <p className="text-sm text-muted-foreground">Ages 2-12</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <button
                        onClick={() => setFormData({ ...formData, children: Math.max(0, formData.children - 1) })}
                        className="w-8 h-8 rounded-full bg-background border border-input flex items-center justify-center hover:border-primary transition-colors"
                      >
                        <Minus className="w-4 h-4" />
                      </button>
                      <span className="w-8 text-center font-medium">{formData.children}</span>
                      <button
                        onClick={() => setFormData({ ...formData, children: Math.min(6, formData.children + 1) })}
                        className="w-8 h-8 rounded-full bg-background border border-input flex items-center justify-center hover:border-primary transition-colors"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>

                <Button
                  variant="default"
                  size="lg"
                  className="w-full"
                  onClick={() => setStep(2)}
                  disabled={!formData.checkIn || !formData.checkOut}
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
                  <h2 className="heading-card text-foreground">Choose Your Accommodation</h2>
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

                <div className="grid gap-6">
                  {rooms.map((room) => (
                    <div
                      key={room.id}
                      onClick={() => setFormData({ ...formData, selectedRoom: room.id })}
                      className={`flex flex-col md:flex-row bg-card rounded-2xl overflow-hidden shadow-soft cursor-pointer transition-all hover-lift ${
                        formData.selectedRoom === room.id ? 'ring-2 ring-primary' : ''
                      }`}
                    >
                      <div className="md:w-1/3 aspect-video md:aspect-auto">
                        <img src={room.image} alt={room.name} className="w-full h-full object-cover" />
                      </div>
                      <div className="flex-1 p-6 flex flex-col justify-between">
                        <div>
                          <h3 className="heading-card text-foreground mb-2">{room.name}</h3>
                          <p className="text-sm text-muted-foreground">Up to {room.maxGuests} guests</p>
                        </div>
                        <div className="flex items-center justify-between mt-4">
                          <div>
                            <span className="text-2xl font-serif font-semibold text-primary">
                              ₹{(room.price * totalNights).toLocaleString()}
                            </span>
                            <span className="text-sm text-muted-foreground"> total</span>
                          </div>
                          <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center ${
                            formData.selectedRoom === room.id
                              ? 'bg-primary border-primary'
                              : 'border-muted-foreground'
                          }`}>
                            {formData.selectedRoom === room.id && <Check className="w-4 h-4 text-primary-foreground" />}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                <Button
                  variant="default"
                  size="lg"
                  className="w-full"
                  onClick={() => setStep(3)}
                  disabled={!formData.selectedRoom}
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
                        required
                        value={formData.lastName}
                        onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                        className="w-full h-12 px-4 rounded-lg bg-background border border-input focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-label text-muted-foreground mb-2 block">Email *</label>
                      <input
                        type="email"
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
                      value={formData.specialRequests}
                      onChange={(e) => setFormData({ ...formData, specialRequests: e.target.value })}
                      rows={4}
                      className="w-full px-4 py-3 rounded-lg bg-background border border-input focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all outline-none resize-none"
                      placeholder="Airport pickup, dietary requirements, celebration arrangements..."
                    />
                  </div>
                </div>

                {/* Booking Summary */}
                <div className="bg-secondary/30 rounded-2xl p-8">
                  <h3 className="heading-card text-foreground mb-6">Booking Summary</h3>
                  <div className="space-y-4 mb-6">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">{selectedRoomData?.name}</span>
                      <span className="text-foreground">₹{selectedRoomData?.price.toLocaleString()}/night</span>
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
                    <div className="border-t border-border pt-4 flex justify-between">
                      <span className="font-medium text-foreground">Total ({totalNights} nights)</span>
                      <span className="text-2xl font-serif font-semibold text-primary">
                        ₹{totalPrice.toLocaleString()}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex gap-4">
                  <Button variant="outline" size="lg" onClick={() => setStep(2)} className="flex-1">
                    Back
                  </Button>
                  <Button type="submit" variant="hero" size="lg" className="flex-1">
                    Confirm Booking
                  </Button>
                </div>
              </form>
            )}
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default Booking;
