import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { popularDestinations } from '@/data/properties';

export const PopularDestinations = () => {
  return (
    <section className="py-24 bg-background">
      <div className="container mx-auto px-4">
        <div className="text-center mb-12">
          <span className="text-label text-primary mb-4 block">Explore India</span>
          <h2 className="heading-section text-foreground mb-4">
            Popular Destinations
          </h2>
          <p className="text-body max-w-2xl mx-auto">
            From beaches to mountains, heritage cities to tech hubs - 
            discover the best stays across India's most sought-after destinations.
          </p>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {popularDestinations.map((dest, index) => (
            <Link
              key={dest.name}
              to={`/properties?q=${dest.name}`}
              className="group relative aspect-[3/4] rounded-2xl overflow-hidden animate-fade-in-up"
              style={{ animationDelay: `${index * 100}ms` }}
            >
              <img
                src={dest.image}
                alt={dest.name}
                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-charcoal/80 via-charcoal/20 to-transparent" />
              <div className="absolute inset-0 flex flex-col items-center justify-end p-4 text-center">
                <h3 className="font-serif text-xl font-semibold text-primary-foreground mb-1">
                  {dest.name}
                </h3>
                <span className="text-sm text-primary-foreground/70">
                  {dest.propertyCount} properties
                </span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
};
