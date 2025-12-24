import { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { PropertyGallery } from '@/components/property-detail/PropertyGallery';
import { PropertyInfo } from '@/components/property-detail/PropertyInfo';
import { PropertyAmenities } from '@/components/property-detail/PropertyAmenities';
import { RoomCard } from '@/components/property-detail/RoomCard';
import { BookingWidget } from '@/components/property-detail/BookingWidget';
import { ChevronLeft, Share2, Heart } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { getPropertyBySlug, type Room } from '@/data/properties';
import { toast } from 'sonner';

const PropertyDetail = () => {
  const { slug } = useParams<{ slug: string }>();
  const property = getPropertyBySlug(slug || '');
  const [selectedRoom, setSelectedRoom] = useState<Room | null>(null);
  const [isFavorite, setIsFavorite] = useState(false);

  if (!property) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main className="pt-24">
          <div className="container mx-auto px-4 py-20 text-center">
            <h1 className="heading-section text-foreground mb-4">Property Not Found</h1>
            <p className="text-body mb-8">The property you're looking for doesn't exist.</p>
            <Link to="/properties">
              <Button>Browse Properties</Button>
            </Link>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  const handleShare = async () => {
    if (navigator.share) {
      await navigator.share({
        title: property.name,
        text: property.shortDescription,
        url: window.location.href,
      });
    } else {
      await navigator.clipboard.writeText(window.location.href);
      toast.success('Link copied to clipboard');
    }
  };

  const handleFavorite = () => {
    setIsFavorite(!isFavorite);
    toast.success(isFavorite ? 'Removed from favorites' : 'Added to favorites');
  };

  const handleSelectRoom = (room: Room) => {
    setSelectedRoom(room);
    toast.success(`${room.name} selected`);
    // Scroll to booking widget on mobile
    const widget = document.getElementById('booking-widget');
    if (widget && window.innerWidth < 1024) {
      widget.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <Header />
      
      <main className="pt-20">
        {/* Breadcrumb & Actions */}
        <section className="py-4 bg-secondary/30">
          <div className="container mx-auto px-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <Link 
                  to="/properties" 
                  className="flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors"
                >
                  <ChevronLeft className="w-4 h-4" />
                  <span className="text-sm">Back to Properties</span>
                </Link>
              </div>
              <div className="flex items-center gap-2">
                <Button variant="ghost" size="sm" onClick={handleShare}>
                  <Share2 className="w-4 h-4 mr-2" />
                  Share
                </Button>
                <Button 
                  variant="ghost" 
                  size="sm" 
                  onClick={handleFavorite}
                  className={isFavorite ? 'text-destructive' : ''}
                >
                  <Heart className={`w-4 h-4 mr-2 ${isFavorite ? 'fill-current' : ''}`} />
                  Save
                </Button>
              </div>
            </div>
          </div>
        </section>

        {/* Gallery */}
        <section className="container mx-auto px-4 py-6">
          <PropertyGallery images={property.images} propertyName={property.name} />
        </section>

        {/* Main Content */}
        <section className="container mx-auto px-4 py-8">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 lg:gap-12">
            {/* Left Column - Property Info */}
            <div className="lg:col-span-2 space-y-10">
              <PropertyInfo property={property} />
              
              <div className="h-px bg-border" />
              
              <PropertyAmenities amenities={property.amenities} />
              
              <div className="h-px bg-border" />
              
              {/* Room Types */}
              <div className="space-y-6">
                <h3 className="heading-card text-foreground">Available Rooms</h3>
                <div className="space-y-4">
                  {property.rooms.map((room) => (
                    <RoomCard 
                      key={room.id} 
                      room={room} 
                      onSelect={handleSelectRoom}
                    />
                  ))}
                </div>
              </div>
            </div>

            {/* Right Column - Booking Widget */}
            <div id="booking-widget">
              <BookingWidget property={property} selectedRoom={selectedRoom} />
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
};

export default PropertyDetail;
