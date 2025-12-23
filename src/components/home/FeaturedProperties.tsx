import { Link } from 'react-router-dom';
import { ArrowRight, Star, MapPin, Users, Heart } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { getFeaturedProperties } from '@/data/properties';

export const FeaturedProperties = () => {
  const featuredProperties = getFeaturedProperties();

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
          {featuredProperties.map((property, index) => (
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
      </div>
    </section>
  );
};
