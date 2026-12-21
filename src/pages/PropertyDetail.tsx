import { readMealOptions } from '@/lib/mealPricing';
import { useState, useEffect } from 'react';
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
import { getPropertyBySlug, type Property, type Room } from '@/data/properties';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { Skeleton } from '@/components/ui/skeleton';
import type { PriceRule } from '@/lib/roomPricing';
import { listedMealOptions, listedPrice } from '@/lib/commission';

const PropertyDetail = () => {
  const { slug } = useParams<{ slug: string }>();
  const [property, setProperty] = useState<Property | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedRoom, setSelectedRoom] = useState<Room | null>(null);
  const [isFavorite, setIsFavorite] = useState(false);
  const [priceRules, setPriceRules] = useState<PriceRule[]>([]);

  useEffect(() => {
    const fetchProperty = async () => {
      if (!slug) {
        setLoading(false);
        return;
      }

      try {
        // First try to fetch from Supabase by ID
        const { data, error } = await supabase
          .from('properties')
          .select(`
            id,
            name,
            description,
            city,
            country,
            address,
            property_type,
            rating,
            review_count,
            cover_image,
            is_published,
            commission_percentage,
            property_images(image_url, display_order),
            property_amenities(amenities(name)),
            room_types(
              id,
              name,
              description,
              image_url,
              base_price,
              max_occupancy,
              extra_bed_price,
              meal_options,
              total_rooms,
              bed_type,
              room_size
            )
          `)
          .eq('id', slug)
          .single();

        if (!error && data) {
          // Map Supabase data to Property format
          const images = [
            data.cover_image,
            ...(data.property_images?.sort((a: any, b: any) => (a.display_order || 0) - (b.display_order || 0)).map((img: any) => img.image_url) || [])
          ].filter(Boolean) as string[];

          const amenities = data.property_amenities?.map((pa: any) => pa.amenities?.name).filter(Boolean) || [];

          // Guests only ever see prices with the property's commission included.
          const commission = Number(data.commission_percentage) || 0;
          const rooms: Room[] = data.room_types?.map((rt: any) => ({
            id: rt.id,
            name: rt.name,
            description: rt.description || '',
            image: rt.image_url || '/placeholder.svg',
            price: listedPrice(rt.base_price, commission),
            maxGuests: rt.max_occupancy,
            extraBedPrice: listedPrice(Number(rt.extra_bed_price), commission),
            mealOptions: listedMealOptions(readMealOptions(rt.meal_options), commission),
            totalRooms: rt.total_rooms,
            beds: 1,
            baths: 1,
            size: parseInt(rt.room_size) || 400,
            amenities: ['Free WiFi', 'AC', ...(rt.meal_options?.breakfast?.available && !rt.meal_options?.breakfast?.price ? ['Complimentary Breakfast'] : [])],
          })) || [];

          const mappedProperty: Property = {
            id: data.id,
            slug: data.id,
            name: data.name,
            type: data.property_type as any,
            description: data.description || '',
            shortDescription: data.description?.substring(0, 100) || '',
            location: `${data.address}, ${data.city}`,
            city: data.city,
            state: data.country,
            image: data.cover_image || '/placeholder.svg',
            images: images.length > 0 ? images : ['/placeholder.svg'],
            rating: data.rating || 4.5,
            reviewCount: data.review_count || 0,
            priceFrom: rooms[0]?.price || 5000,
            amenities: amenities.length > 0 ? amenities : ['Free WiFi', 'Parking', 'AC'],
            highlights: ['Great Location', 'Excellent Service'],
            rooms: rooms.length > 0 ? rooms : [{
              id: 'default',
              name: 'Standard Room',
              description: 'Comfortable room with all amenities',
              image: '/placeholder.svg',
              price: 5000,
              maxGuests: 2,
              beds: 1,
              baths: 1,
              size: 400,
              amenities: ['Free WiFi', 'AC'],
            }],
            featured: false,
            verified: true,
          };

          setProperty(mappedProperty);

          const roomIds = (data.room_types || []).map((rt: any) => rt.id);
          if (roomIds.length) {
            const { data: rules } = await supabase
              .from('room_pricing')
              .select('room_type_id, start_date, end_date, price')
              .in('room_type_id', roomIds);
            setPriceRules((rules || []).map(rule => ({ ...rule, price: listedPrice(rule.price, commission) })));
          }
        } else {
          // Fallback to static data by slug
          const staticProperty = getPropertyBySlug(slug);
          setProperty(staticProperty || null);
        }
      } catch (error) {
        console.error('Error fetching property:', error);
        // Fallback to static data
        const staticProperty = getPropertyBySlug(slug);
        setProperty(staticProperty || null);
      } finally {
        setLoading(false);
      }
    };

    fetchProperty();
  }, [slug]);

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main className="pt-24">
          <div className="container mx-auto px-4 py-8">
            <Skeleton className="h-96 w-full rounded-2xl mb-8" />
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              <div className="lg:col-span-2 space-y-6">
                <Skeleton className="h-8 w-1/2" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-3/4" />
              </div>
              <Skeleton className="h-64 w-full" />
            </div>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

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
              <BookingWidget property={property} selectedRoom={selectedRoom} priceRules={priceRules} />
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
};

export default PropertyDetail;
