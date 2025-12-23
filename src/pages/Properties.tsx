import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { Button } from '@/components/ui/button';
import { Star, MapPin, Heart, SlidersHorizontal, X, Users } from 'lucide-react';
import { properties, propertyTypes, searchProperties } from '@/data/properties';

const Properties = () => {
  const [searchParams] = useSearchParams();
  const initialQuery = searchParams.get('q') || '';
  const initialType = searchParams.get('type') || 'all';

  const [query, setQuery] = useState(initialQuery);
  const [selectedType, setSelectedType] = useState(initialType);
  const [priceRange, setPriceRange] = useState<[number, number]>([0, 50000]);
  const [showFilters, setShowFilters] = useState(false);

  const filteredProperties = searchProperties(query, selectedType, priceRange[0], priceRange[1]);

  return (
    <div className="min-h-screen bg-background">
      <Header />
      
      <main className="pt-24">
        {/* Page Header */}
        <section className="py-12 bg-secondary/30">
          <div className="container mx-auto px-4">
            <h1 className="heading-section text-foreground mb-4">
              {query ? `Properties in "${query}"` : 'All Properties'}
            </h1>
            <p className="text-body text-muted-foreground">
              {filteredProperties.length} properties available
            </p>
          </div>
        </section>

        {/* Filters */}
        <section className="py-6 border-b border-border sticky top-20 bg-background/95 backdrop-blur-md z-40">
          <div className="container mx-auto px-4">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
              {/* Search */}
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by name or location..."
                className="w-full md:w-80 h-10 px-4 rounded-lg bg-background border border-input focus:border-primary outline-none"
              />
              
              {/* Type Tabs */}
              <div className="flex items-center gap-2 overflow-x-auto pb-2 md:pb-0">
                {propertyTypes.slice(0, 5).map((type) => (
                  <button
                    key={type.value}
                    onClick={() => setSelectedType(type.value)}
                    className={`px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-all ${
                      selectedType === type.value
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-secondary text-secondary-foreground hover:bg-secondary/80'
                    }`}
                  >
                    {type.icon} {type.label}
                  </button>
                ))}
              </div>

              <Button variant="outline" size="sm" onClick={() => setShowFilters(!showFilters)}>
                <SlidersHorizontal className="w-4 h-4 mr-2" />
                Filters
              </Button>
            </div>

            {showFilters && (
              <div className="mt-6 p-6 rounded-xl bg-card border border-border">
                <div className="flex items-center gap-4">
                  <span className="text-sm font-medium">Price Range:</span>
                  <input
                    type="number"
                    value={priceRange[0]}
                    onChange={(e) => setPriceRange([Number(e.target.value), priceRange[1]])}
                    className="w-24 h-9 px-3 rounded-lg border border-input"
                    placeholder="Min"
                  />
                  <span>to</span>
                  <input
                    type="number"
                    value={priceRange[1]}
                    onChange={(e) => setPriceRange([priceRange[0], Number(e.target.value)])}
                    className="w-24 h-9 px-3 rounded-lg border border-input"
                    placeholder="Max"
                  />
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Results Grid */}
        <section className="py-12">
          <div className="container mx-auto px-4">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {filteredProperties.map((property, index) => (
                <Link
                  key={property.id}
                  to={`/property/${property.slug}`}
                  className="group bg-card rounded-2xl overflow-hidden shadow-soft hover-lift animate-fade-in-up"
                  style={{ animationDelay: `${index * 50}ms` }}
                >
                  <div className="relative image-zoom aspect-[4/3]">
                    <img src={property.image} alt={property.name} className="w-full h-full object-cover" />
                    <button 
                      className="absolute top-3 right-3 w-9 h-9 rounded-full bg-background/80 backdrop-blur-sm flex items-center justify-center"
                      onClick={(e) => e.preventDefault()}
                    >
                      <Heart className="w-4 h-4 text-muted-foreground" />
                    </button>
                    <span className="absolute top-3 left-3 px-3 py-1 text-xs font-medium rounded-full bg-primary/90 text-primary-foreground capitalize">
                      {property.type}
                    </span>
                  </div>

                  <div className="p-5 space-y-3">
                    <div className="flex items-center gap-1 text-muted-foreground">
                      <MapPin className="w-3.5 h-3.5" />
                      <span className="text-xs truncate">{property.location}</span>
                    </div>

                    <h3 className="heading-card text-foreground group-hover:text-primary transition-colors line-clamp-1">
                      {property.name}
                    </h3>

                    <div className="flex items-center gap-2">
                      <div className="flex items-center gap-1 text-gold">
                        <Star className="w-4 h-4 fill-current" />
                        <span className="text-sm font-semibold">{property.rating}</span>
                      </div>
                      <span className="text-xs text-muted-foreground">({property.reviewCount})</span>
                    </div>

                    <div className="pt-3 border-t border-border flex items-end justify-between">
                      <div>
                        <span className="text-xl font-serif font-semibold text-primary">
                          ₹{property.priceFrom.toLocaleString()}
                        </span>
                        <span className="text-sm text-muted-foreground">/night</span>
                      </div>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
};

export default Properties;