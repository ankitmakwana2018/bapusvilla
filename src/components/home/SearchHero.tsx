import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CalendarDays, Users, MapPin, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import heroImage from '@/assets/property-resort.jpg';

export const SearchHero = () => {
  const navigate = useNavigate();
  const [destination, setDestination] = useState('');
  const [checkIn, setCheckIn] = useState('');
  const [checkOut, setCheckOut] = useState('');
  const [guests, setGuests] = useState('2');

  const handleSearch = () => {
    const params = new URLSearchParams();
    if (destination) params.set('q', destination);
    if (checkIn) params.set('checkIn', checkIn);
    if (checkOut) params.set('checkOut', checkOut);
    if (guests) params.set('guests', guests);
    navigate(`/properties?${params.toString()}`);
  };

  return (
    <section className="relative min-h-[90vh] flex items-center justify-center overflow-hidden">
      {/* Background Image */}
      <div className="absolute inset-0">
        <img
          src={heroImage}
          alt="Luxury resort with pool and palm trees"
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-charcoal/40 via-charcoal/30 to-charcoal/70" />
      </div>

      {/* Content */}
      <div className="relative z-10 container mx-auto px-4 pt-32 pb-16">
        <div className="max-w-5xl mx-auto text-center">
          {/* Badge */}
          <div className="inline-flex items-center gap-2 bg-primary-foreground/10 backdrop-blur-sm border border-primary-foreground/20 rounded-full px-5 py-2 mb-8 animate-fade-in">
            <span className="text-primary-foreground text-sm font-medium tracking-wide">
              India's Premier Booking Platform
            </span>
          </div>

          {/* Heading */}
          <h1 className="heading-display text-primary-foreground mb-6 animate-fade-in-up">
            Find Your Perfect
            <span className="block text-gold">Stay Anywhere</span>
          </h1>

          {/* Subheading */}
          <p className="text-lg md:text-xl text-primary-foreground/80 max-w-2xl mx-auto mb-12 animate-fade-in-up animation-delay-200">
            Discover 500+ handpicked hotels, villas, resorts, and unique stays
            across India. Book with confidence.
          </p>

          {/* Search Form */}
          <div className="glass-card rounded-2xl p-4 md:p-6 max-w-5xl mx-auto animate-fade-in-up animation-delay-400">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
              {/* Destination */}
              <div className="md:col-span-2 space-y-2">
                <label className="text-label text-muted-foreground text-left block">Where to?</label>
                <div className="relative">
                  <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                  <input
                    type="text"
                    value={destination}
                    onChange={(e) => setDestination(e.target.value)}
                    placeholder="Goa, Mumbai, Jaipur..."
                    className="w-full h-12 pl-11 pr-4 rounded-lg bg-background border border-input focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all outline-none"
                  />
                </div>
              </div>

              {/* Check In */}
              <div className="space-y-2">
                <label className="text-label text-muted-foreground text-left block">Check In</label>
                <div className="relative">
                  <CalendarDays className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                  <input
                    type="date"
                    value={checkIn}
                    onChange={(e) => setCheckIn(e.target.value)}
                    className="w-full h-12 pl-11 pr-4 rounded-lg bg-background border border-input focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all outline-none"
                  />
                </div>
              </div>

              {/* Check Out */}
              <div className="space-y-2">
                <label className="text-label text-muted-foreground text-left block">Check Out</label>
                <div className="relative">
                  <CalendarDays className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                  <input
                    type="date"
                    value={checkOut}
                    onChange={(e) => setCheckOut(e.target.value)}
                    className="w-full h-12 pl-11 pr-4 rounded-lg bg-background border border-input focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all outline-none"
                  />
                </div>
              </div>

              {/* Search Button */}
              <div className="flex items-end md:col-span-2 lg:col-span-1">
                <Button 
                  variant="default" 
                  size="lg" 
                  className="w-full h-12"
                  onClick={handleSearch}
                >
                  <Search className="w-5 h-5 mr-2" />
                  Search
                </Button>
              </div>
            </div>
          </div>

          {/* Quick Stats */}
          <div className="flex flex-wrap items-center justify-center gap-8 md:gap-16 mt-12 text-primary-foreground/70 animate-fade-in-up animation-delay-600">
            <div className="text-center">
              <span className="block text-3xl font-serif font-bold text-primary-foreground">500+</span>
              <span className="text-sm">Properties</span>
            </div>
            <div className="text-center">
              <span className="block text-3xl font-serif font-bold text-primary-foreground">50+</span>
              <span className="text-sm">Destinations</span>
            </div>
            <div className="text-center">
              <span className="block text-3xl font-serif font-bold text-primary-foreground">10K+</span>
              <span className="text-sm">Happy Guests</span>
            </div>
            <div className="text-center">
              <span className="block text-3xl font-serif font-bold text-primary-foreground">4.8★</span>
              <span className="text-sm">Average Rating</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
