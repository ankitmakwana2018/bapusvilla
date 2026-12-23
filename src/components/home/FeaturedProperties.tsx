import { Link } from 'react-router-dom';
import { ArrowRight, Star, MapPin, Heart } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { useEffect, useState } from 'react';

interface Property {
  id: string;
  slug: string;
  name: string;
  image: string;
  location: string;
  type: string;
  rating: number;
  reviewCount: number;
  priceFrom: number;
  verified: boolean;
}

export const FeaturedProperties = () => {
  const [properties, setProperties] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    const fetchProperties = async () => {
      try {
        const { data, error } = await supabase
          .from('properties')
          .select(`
            id,
            name,
            city,
            country,
            property_type,
            rating,
            review_count,
            cover_image,
            is_featured
          `)
          .eq('is_published', true)
          .eq('status', 'approved')
          .order('is_featured', { ascending: false })
          .limit(4);

        if (error) throw error;
        const { data: prices, error: priceError } = await supabase.rpc('listed_property_prices');
        if (priceError) throw priceError;
        const priceFrom = new Map((prices || []).map(p => [p.property_id, Number(p.price_from)]));

        if (data && data.length > 0) {
          const mappedProperties: Property[] = data.map((p) => ({
            id: p.id,
            slug: p.id,
            name: p.name,
            image: p.cover_image || '/placeholder.svg',
            location: `${p.city}, ${p.country}`,
            type: p.property_type,
            rating: p.rating || 4.5,
            reviewCount: p.review_count || 0,
            priceFrom: priceFrom.get(p.id) ?? 0,
            verified: true
          }));
          setProperties(mappedProperties);
        } else {
          setProperties([]);
        }
      } catch (error) {
        console.error('Error fetching properties:', error);
        setLoadError(true);
        setProperties([]);
      } finally {
        setLoading(false);
      }
    };

    fetchProperties();
  }, []);

  return (
    <section className="py-24 bg-background">
      <div className="container mx-auto px-4">
        {/* Section Header */}
        <div className="flex flex-col md:flex-row items-start md:items-end justify-between gap-4 mb-12">
          <div>
            <span className="text-label text-primary mb-4 block">Featured Properties</span>
            <h2 className="heading-section text-foreground">
              Handpicked Stays for You
            </h2>
          </div>
          <Button variant="luxury-outline" asChild>
            <Link to="/properties">
              View All Properties
              <ArrowRight className="w-4 h-4 ml-2" />
            </Link>
          </Button>
        </div>

        {/* Properties Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {properties.map((property, index) => (
            <Link
              key={property.id}
              to={`/property/${property.slug}`}
              className="group bg-card rounded-2xl overflow-hidden shadow-soft hover-lift animate-fade-in-up"
              style={{ animationDelay: `${index * 100}ms` }}
            >
              {/* Image */}
              <div className="relative image-zoom aspect-[4/3]">
                <img
                  src={property.image}
                  alt={property.name}
                  className="w-full h-full object-cover"
                />
                {/* Wishlist Button */}
                <button 
                  className="absolute top-3 right-3 w-9 h-9 rounded-full bg-background/80 backdrop-blur-sm flex items-center justify-center hover:bg-background transition-colors"
                  onClick={(e) => { e.preventDefault(); }}
                >
                  <Heart className="w-4 h-4 text-muted-foreground" />
                </button>
                {/* Type Badge */}
                <span className="absolute top-3 left-3 px-3 py-1 text-xs font-medium rounded-full bg-primary/90 text-primary-foreground capitalize">
                  {property.type}
                </span>
              </div>

              {/* Content */}
              <div className="p-5 space-y-3">
                {/* Location */}
                <div className="flex items-center gap-1 text-muted-foreground">
                  <MapPin className="w-3.5 h-3.5" />
                  <span className="text-xs">{property.location}</span>
                </div>

                {/* Name */}
                <h3 className="heading-card text-foreground group-hover:text-primary transition-colors line-clamp-1">
                  {property.name}
                </h3>

                {/* Rating */}
                <div className="flex items-center gap-2">
                  <div className="flex items-center gap-1 text-gold">
                    <Star className="w-4 h-4 fill-current" />
                    <span className="text-sm font-semibold">{property.rating}</span>
                  </div>
                  <span className="text-xs text-muted-foreground">
                    ({property.reviewCount} reviews)
                  </span>
                </div>

                {/* Price */}
                <div className="pt-3 border-t border-border flex items-end justify-between">
                  <div>
                    <span className="text-xl font-serif font-semibold text-primary">
                      ₹{property.priceFrom.toLocaleString()}
                    </span>
                    <span className="text-sm text-muted-foreground">/night</span>
                  </div>
                  {property.verified && (
                    <span className="text-xs text-green-600 font-medium flex items-center gap-1">
                      ✓ Verified
                    </span>
                  )}
                </div>
              </div>
            </Link>
          ))}
        </div>
        {loading && <p className="text-center text-muted-foreground">Loading featured properties...</p>}
        {!loading && loadError && <p role="alert" className="text-center text-muted-foreground">Unable to load featured properties. Please refresh to try again.</p>}
        {!loading && !loadError && properties.length === 0 && <p className="text-center text-muted-foreground">No featured properties available right now.</p>}
      </div>
    </section>
  );
};
