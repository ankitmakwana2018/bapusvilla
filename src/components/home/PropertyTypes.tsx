import { Link } from 'react-router-dom';
import { propertyTypes } from '@/data/properties';

export const PropertyTypes = () => {
  return (
    <section className="py-16 bg-secondary/30">
      <div className="container mx-auto px-4">
        <div className="text-center mb-10">
          <span className="text-label text-primary mb-4 block">Browse by Type</span>
          <h2 className="heading-section text-foreground">
            Find Your Ideal Stay
          </h2>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-7 gap-4">
          {propertyTypes.map((type, index) => (
            <Link
              key={type.value}
              to={`/properties?type=${type.value}`}
              className="group flex flex-col items-center justify-center p-6 rounded-2xl bg-card border border-border hover:border-primary hover:shadow-soft transition-all animate-fade-in-up"
              style={{ animationDelay: `${index * 50}ms` }}
            >
              <span className="text-3xl mb-3">{type.icon}</span>
              <span className="text-sm font-medium text-foreground group-hover:text-primary transition-colors">
                {type.label}
              </span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
};
