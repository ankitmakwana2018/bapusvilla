import { Waves, Utensils, Sparkles, Car, Wifi, Shield } from 'lucide-react';

const features = [
  {
    icon: Waves,
    title: 'Private Pools',
    description: 'Each villa features its own infinity pool with stunning views.',
  },
  {
    icon: Utensils,
    title: 'Gourmet Dining',
    description: 'In-villa chefs preparing authentic Goan and international cuisine.',
  },
  {
    icon: Sparkles,
    title: 'Spa & Wellness',
    description: 'Rejuvenate with traditional Ayurvedic treatments and massages.',
  },
  {
    icon: Car,
    title: 'Airport Transfer',
    description: 'Complimentary luxury vehicle pickup from Goa International Airport.',
  },
  {
    icon: Wifi,
    title: 'High-Speed WiFi',
    description: 'Stay connected with fiber-optic internet throughout the property.',
  },
  {
    icon: Shield,
    title: '24/7 Concierge',
    description: 'Dedicated staff to fulfill your every request, day or night.',
  },
];

export const FeaturesSection = () => {
  return (
    <section className="py-24 bg-secondary/50">
      <div className="container mx-auto px-4">
        {/* Section Header */}
        <div className="text-center max-w-2xl mx-auto mb-16">
          <span className="text-label text-primary mb-4 block">Why Choose Us</span>
          <h2 className="heading-section text-foreground mb-6">
            Unparalleled Luxury Experience
          </h2>
          <p className="text-body">
            From the moment you arrive, every detail is crafted to ensure your stay
            is nothing short of extraordinary.
          </p>
        </div>

        {/* Features Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {features.map((feature, index) => (
            <div
              key={feature.title}
              className="group p-8 rounded-2xl bg-card hover:bg-primary transition-all duration-500 hover-lift animate-fade-in-up"
              style={{ animationDelay: `${index * 100}ms` }}
            >
              <div className="w-14 h-14 rounded-xl bg-primary/10 group-hover:bg-primary-foreground/20 flex items-center justify-center mb-6 transition-colors duration-500">
                <feature.icon className="w-7 h-7 text-primary group-hover:text-primary-foreground transition-colors duration-500" />
              </div>
              <h3 className="heading-card text-foreground group-hover:text-primary-foreground mb-3 transition-colors duration-500">
                {feature.title}
              </h3>
              <p className="text-muted-foreground group-hover:text-primary-foreground/80 transition-colors duration-500">
                {feature.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
