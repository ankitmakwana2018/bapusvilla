import { Link } from 'react-router-dom';
import { ArrowRight, Users, Bed, Bath, Wifi, Car, UtensilsCrossed } from 'lucide-react';
import { Button } from '@/components/ui/button';
import roomDeluxe from '@/assets/room-deluxe.jpg';
import roomSuite from '@/assets/room-suite.jpg';
import roomFamily from '@/assets/room-family.jpg';

const rooms = [
  {
    id: 1,
    name: 'Deluxe Room',
    slug: 'deluxe-room',
    description: 'Elegant comfort with tropical garden views and traditional Goan charm.',
    image: roomDeluxe,
    price: 8500,
    guests: 2,
    beds: 1,
    baths: 1,
    amenities: ['Free WiFi', 'Breakfast', 'Garden View'],
  },
  {
    id: 2,
    name: 'Pool Suite',
    slug: 'pool-suite',
    description: 'Spacious suite with private plunge pool and panoramic ocean views.',
    image: roomSuite,
    price: 15000,
    guests: 4,
    beds: 2,
    baths: 2,
    amenities: ['Private Pool', 'Ocean View', 'Butler Service'],
  },
  {
    id: 3,
    name: 'Family Villa',
    slug: 'family-villa',
    description: 'Expansive villa perfect for families with private garden and pool.',
    image: roomFamily,
    price: 25000,
    guests: 8,
    beds: 4,
    baths: 3,
    amenities: ['Private Pool', 'Full Kitchen', 'Garden'],
  },
];

export const RoomsPreview = () => {
  return (
    <section className="py-24 bg-background">
      <div className="container mx-auto px-4">
        {/* Section Header */}
        <div className="text-center max-w-2xl mx-auto mb-16">
          <span className="text-label text-primary mb-4 block">Accommodations</span>
          <h2 className="heading-section text-foreground mb-6">
            Handpicked Luxury Stays
          </h2>
          <p className="text-body">
            Each of our villas is thoughtfully designed to offer the perfect blend of
            traditional Goan architecture and modern luxury amenities.
          </p>
        </div>

        {/* Rooms Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {rooms.map((room, index) => (
            <article
              key={room.id}
              className="group bg-card rounded-2xl overflow-hidden shadow-soft hover-lift animate-fade-in-up"
              style={{ animationDelay: `${index * 150}ms` }}
            >
              {/* Image */}
              <div className="image-zoom aspect-[4/3]">
                <img
                  src={room.image}
                  alt={room.name}
                  className="w-full h-full object-cover"
                />
              </div>

              {/* Content */}
              <div className="p-6 space-y-4">
                {/* Title & Price */}
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h3 className="heading-card text-foreground group-hover:text-primary transition-colors">
                      {room.name}
                    </h3>
                    <p className="text-sm text-muted-foreground mt-1">
                      {room.description}
                    </p>
                  </div>
                </div>

                {/* Specs */}
                <div className="flex items-center gap-6 py-4 border-y border-border">
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Users className="w-4 h-4" />
                    <span className="text-sm">{room.guests}</span>
                  </div>
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Bed className="w-4 h-4" />
                    <span className="text-sm">{room.beds}</span>
                  </div>
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Bath className="w-4 h-4" />
                    <span className="text-sm">{room.baths}</span>
                  </div>
                </div>

                {/* Amenities */}
                <div className="flex flex-wrap gap-2">
                  {room.amenities.map((amenity) => (
                    <span
                      key={amenity}
                      className="px-3 py-1 text-xs font-medium rounded-full bg-secondary text-secondary-foreground"
                    >
                      {amenity}
                    </span>
                  ))}
                </div>

                {/* Price & CTA */}
                <div className="flex items-center justify-between pt-2">
                  <div>
                    <span className="text-2xl font-serif font-semibold text-primary">
                      ₹{room.price.toLocaleString()}
                    </span>
                    <span className="text-sm text-muted-foreground">/night</span>
                  </div>
                  <Button variant="luxury-outline" size="sm" asChild>
                    <Link to={`/rooms/${room.slug}`}>
                      View Details
                      <ArrowRight className="w-4 h-4 ml-1" />
                    </Link>
                  </Button>
                </div>
              </div>
            </article>
          ))}
        </div>

        {/* View All */}
        <div className="text-center mt-12">
          <Button variant="luxury" size="lg" asChild>
            <Link to="/rooms">
              View All Villas
              <ArrowRight className="w-5 h-5 ml-2" />
            </Link>
          </Button>
        </div>
      </div>
    </section>
  );
};
