import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { Button } from '@/components/ui/button';
import { Users, Bed, Bath, ArrowRight, SlidersHorizontal, X } from 'lucide-react';
import roomDeluxe from '@/assets/room-deluxe.jpg';
import roomSuite from '@/assets/room-suite.jpg';
import roomFamily from '@/assets/room-family.jpg';

const allRooms = [
  {
    id: 1,
    name: 'Deluxe Room',
    slug: 'deluxe-room',
    category: 'room',
    description: 'Elegant comfort with tropical garden views and traditional Goan charm. Perfect for couples seeking a peaceful retreat.',
    image: roomDeluxe,
    price: 8500,
    guests: 2,
    beds: 1,
    baths: 1,
    size: 450,
    amenities: ['Free WiFi', 'Breakfast Included', 'Garden View', 'Air Conditioning', 'Mini Bar'],
  },
  {
    id: 2,
    name: 'Pool Suite',
    slug: 'pool-suite',
    category: 'suite',
    description: 'Spacious suite with private plunge pool and panoramic ocean views. Ideal for romantic getaways.',
    image: roomSuite,
    price: 15000,
    guests: 4,
    beds: 2,
    baths: 2,
    size: 800,
    amenities: ['Private Pool', 'Ocean View', 'Butler Service', 'King Bed', 'Living Area'],
  },
  {
    id: 3,
    name: 'Family Villa',
    slug: 'family-villa',
    category: 'villa',
    description: 'Expansive villa perfect for families with private garden, pool, and multiple bedrooms.',
    image: roomFamily,
    price: 25000,
    guests: 8,
    beds: 4,
    baths: 3,
    size: 1500,
    amenities: ['Private Pool', 'Full Kitchen', 'Garden', 'BBQ Area', 'Kids Play Area'],
  },
  {
    id: 4,
    name: 'Premium Suite',
    slug: 'premium-suite',
    category: 'suite',
    description: 'Luxurious suite with separate living area, stunning views, and premium amenities.',
    image: roomSuite,
    price: 18000,
    guests: 3,
    beds: 1,
    baths: 2,
    size: 650,
    amenities: ['Ocean View', 'Jacuzzi', 'Butler Service', 'Lounge Access', 'Wine Collection'],
  },
  {
    id: 5,
    name: 'Garden Room',
    slug: 'garden-room',
    category: 'room',
    description: 'Cozy room surrounded by lush tropical gardens with private terrace.',
    image: roomDeluxe,
    price: 7500,
    guests: 2,
    beds: 1,
    baths: 1,
    size: 400,
    amenities: ['Free WiFi', 'Garden View', 'Private Terrace', 'Room Service', 'Mini Fridge'],
  },
  {
    id: 6,
    name: 'Grand Villa',
    slug: 'grand-villa',
    category: 'villa',
    description: 'Our flagship villa with ultimate luxury - multiple floors, infinity pool, and dedicated staff.',
    image: roomFamily,
    price: 45000,
    guests: 12,
    beds: 6,
    baths: 5,
    size: 2500,
    amenities: ['Infinity Pool', 'Chef Service', 'Home Theater', 'Gym', 'Staff Quarters'],
  },
];

const categories = [
  { value: 'all', label: 'All Properties' },
  { value: 'room', label: 'Rooms' },
  { value: 'suite', label: 'Suites' },
  { value: 'villa', label: 'Villas' },
];

const Rooms = () => {
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [priceRange, setPriceRange] = useState<[number, number]>([0, 50000]);
  const [showFilters, setShowFilters] = useState(false);

  const filteredRooms = allRooms.filter((room) => {
    const matchesCategory = selectedCategory === 'all' || room.category === selectedCategory;
    const matchesPrice = room.price >= priceRange[0] && room.price <= priceRange[1];
    return matchesCategory && matchesPrice;
  });

  return (
    <div className="min-h-screen bg-background">
      <Header />
      
      <main className="pt-24">
        {/* Page Header */}
        <section className="py-16 bg-secondary/30">
          <div className="container mx-auto px-4 text-center">
            <span className="text-label text-primary mb-4 block">Our Accommodations</span>
            <h1 className="heading-section text-foreground mb-6">
              Find Your Perfect Stay
            </h1>
            <p className="text-body max-w-2xl mx-auto">
              From intimate rooms to grand villas, discover the perfect accommodation
              for your Goa getaway. Each space is designed for ultimate comfort.
            </p>
          </div>
        </section>

        {/* Filters */}
        <section className="py-8 border-b border-border sticky top-20 bg-background/95 backdrop-blur-md z-40">
          <div className="container mx-auto px-4">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
              {/* Category Tabs */}
              <div className="flex w-full md:w-auto min-w-0 max-w-full items-center gap-2 overflow-x-auto pb-2 md:pb-0">
                {categories.map((cat) => (
                  <button
                    key={cat.value}
                    onClick={() => setSelectedCategory(cat.value)}
                    className={`shrink-0 px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-all ${
                      selectedCategory === cat.value
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-secondary text-secondary-foreground hover:bg-secondary/80'
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>

              {/* Filter Toggle */}
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowFilters(!showFilters)}
                className="flex items-center gap-2"
              >
                <SlidersHorizontal className="w-4 h-4" />
                Filters
                {showFilters && <X className="w-4 h-4" />}
              </Button>
            </div>

            {/* Expanded Filters */}
            {showFilters && (
              <div className="mt-6 p-6 rounded-xl bg-card border border-border">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div>
                    <label className="text-label text-muted-foreground mb-2 block">
                      Price Range
                    </label>
                    <div className="flex items-center gap-4">
                      <input
                        type="number"
                        value={priceRange[0]}
                        onChange={(e) => setPriceRange([Number(e.target.value), priceRange[1]])}
                        className="w-full min-w-0 h-10 px-3 rounded-lg bg-background border border-input"
                        placeholder="Min"
                      />
                      <span className="text-muted-foreground">to</span>
                      <input
                        type="number"
                        value={priceRange[1]}
                        onChange={(e) => setPriceRange([priceRange[0], Number(e.target.value)])}
                        className="w-full min-w-0 h-10 px-3 rounded-lg bg-background border border-input"
                        placeholder="Max"
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Results */}
        <section className="py-12">
          <div className="container mx-auto px-4">
            <p className="text-muted-foreground mb-8">
              Showing {filteredRooms.length} {filteredRooms.length === 1 ? 'property' : 'properties'}
            </p>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {filteredRooms.map((room, index) => (
                <article
                  key={room.id}
                  className="group bg-card rounded-2xl overflow-hidden shadow-soft hover-lift flex flex-col md:flex-row animate-fade-in-up"
                  style={{ animationDelay: `${index * 100}ms` }}
                >
                  {/* Image */}
                  <div className="image-zoom md:w-2/5 aspect-[4/3] md:aspect-auto">
                    <img
                      src={room.image}
                      alt={room.name}
                      className="w-full h-full object-cover"
                    />
                  </div>

                  {/* Content */}
                  <div className="flex-1 p-6 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-medium uppercase tracking-wider text-primary">
                          {room.category}
                        </span>
                        <span className="text-sm text-muted-foreground">{room.size} sq ft</span>
                      </div>

                      <h3 className="heading-card text-foreground group-hover:text-primary transition-colors mb-2">
                        {room.name}
                      </h3>
                      <p className="text-sm text-muted-foreground mb-4 line-clamp-2">
                        {room.description}
                      </p>

                      {/* Specs */}
                      <div className="flex items-center gap-4 mb-4">
                        <div className="flex items-center gap-1.5 text-muted-foreground">
                          <Users className="w-4 h-4" />
                          <span className="text-sm">{room.guests}</span>
                        </div>
                        <div className="flex items-center gap-1.5 text-muted-foreground">
                          <Bed className="w-4 h-4" />
                          <span className="text-sm">{room.beds}</span>
                        </div>
                        <div className="flex items-center gap-1.5 text-muted-foreground">
                          <Bath className="w-4 h-4" />
                          <span className="text-sm">{room.baths}</span>
                        </div>
                      </div>

                      {/* Amenities */}
                      <div className="flex flex-wrap gap-1.5 mb-4">
                        {room.amenities.slice(0, 3).map((amenity) => (
                          <span
                            key={amenity}
                            className="px-2 py-0.5 text-xs rounded-full bg-secondary text-secondary-foreground"
                          >
                            {amenity}
                          </span>
                        ))}
                        {room.amenities.length > 3 && (
                          <span className="px-2 py-0.5 text-xs rounded-full bg-secondary text-secondary-foreground">
                            +{room.amenities.length - 3} more
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Price & CTA */}
                    <div className="flex items-center justify-between pt-4 border-t border-border">
                      <div>
                        <span className="text-xl font-serif font-semibold text-primary">
                          ₹{room.price.toLocaleString()}
                        </span>
                        <span className="text-sm text-muted-foreground">/night</span>
                      </div>
                      <Button variant="default" size="sm" asChild>
                        <Link to={`/rooms/${room.slug}`}>
                          Book Now
                          <ArrowRight className="w-4 h-4 ml-1" />
                        </Link>
                      </Button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
};

export default Rooms;
