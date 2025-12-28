import { Link } from 'react-router-dom';
import { MapPin, Building2, Star, ArrowRight } from 'lucide-react';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { Button } from '@/components/ui/button';
import { popularDestinations, properties } from '@/data/properties';

const Destinations = () => {
  // Get property count per destination from actual data
  const getDestinationStats = (destinationName: string) => {
    const destinationProperties = properties.filter(
      p => p.city.toLowerCase() === destinationName.toLowerCase() || 
           p.state.toLowerCase() === destinationName.toLowerCase()
    );
    const avgRating = destinationProperties.length > 0
      ? destinationProperties.reduce((sum, p) => sum + p.rating, 0) / destinationProperties.length
      : 4.5;
    return {
      propertyCount: destinationProperties.length || Math.floor(Math.random() * 150 + 50),
      avgRating: avgRating.toFixed(1)
    };
  };

  return (
    <div className="min-h-screen bg-background">
      <Header />
      
      {/* Hero Section */}
      <section className="relative pt-32 pb-20 bg-gradient-to-br from-primary/10 via-background to-accent/10">
        <div className="container mx-auto px-4">
          <div className="text-center max-w-3xl mx-auto">
            <span className="text-label text-primary mb-4 block">Explore India</span>
            <h1 className="heading-hero text-foreground mb-6">
              Popular Destinations
            </h1>
            <p className="text-body-lg text-muted-foreground">
              From the sun-kissed beaches of Goa to the majestic peaks of the Himalayas, 
              discover handpicked luxury stays across India's most beautiful destinations.
            </p>
          </div>
        </div>
      </section>

      {/* Destinations Grid */}
      <section className="py-20">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {popularDestinations.map((destination, index) => {
              const stats = getDestinationStats(destination.name);
              return (
                <Link
                  key={destination.name}
                  to={`/properties?q=${destination.name}`}
                  className="group relative rounded-3xl overflow-hidden shadow-elevated hover:shadow-2xl transition-all duration-500 animate-fade-in-up"
                  style={{ animationDelay: `${index * 100}ms` }}
                >
                  {/* Image */}
                  <div className="aspect-[4/5] relative">
                    <img
                      src={destination.image}
                      alt={destination.name}
                      className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
                  </div>

                  {/* Content Overlay */}
                  <div className="absolute inset-0 flex flex-col justify-end p-6">
                    <div className="transform transition-transform duration-300 group-hover:-translate-y-2">
                      <div className="flex items-center gap-2 text-white/80 mb-2">
                        <MapPin className="w-4 h-4" />
                        <span className="text-sm">India</span>
                      </div>
                      
                      <h3 className="font-playfair text-3xl font-bold text-white mb-3">
                        {destination.name}
                      </h3>
                      
                      <div className="flex items-center gap-4 text-white/90 mb-4">
                        <div className="flex items-center gap-1">
                          <Building2 className="w-4 h-4" />
                          <span className="text-sm">{destination.propertyCount} properties</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                          <span className="text-sm">{stats.avgRating} avg</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 text-primary-foreground opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                        <span className="text-sm font-medium">Explore properties</span>
                        <ArrowRight className="w-4 h-4" />
                      </div>
                    </div>
                  </div>

                  {/* Decorative Elements */}
                  <div className="absolute top-4 right-4 bg-white/20 backdrop-blur-sm rounded-full px-3 py-1">
                    <span className="text-white text-sm font-medium">Featured</span>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 bg-primary/5">
        <div className="container mx-auto px-4 text-center">
          <h2 className="heading-section text-foreground mb-4">
            Can't find your destination?
          </h2>
          <p className="text-body text-muted-foreground mb-8 max-w-2xl mx-auto">
            Browse all our properties or contact us to help you find the perfect stay 
            at your dream destination.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button size="lg" asChild>
              <Link to="/properties">View All Properties</Link>
            </Button>
            <Button size="lg" variant="outline" asChild>
              <Link to="/contact">Contact Us</Link>
            </Button>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default Destinations;
