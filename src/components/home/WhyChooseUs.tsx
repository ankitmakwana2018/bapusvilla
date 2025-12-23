import { Shield, Clock, CreditCard, Headphones, BadgeCheck, Percent } from 'lucide-react';

const features = [
  {
    icon: Shield,
    title: 'Verified Properties',
    description: 'Every property is personally inspected and verified by our team.',
  },
  {
    icon: CreditCard,
    title: 'Best Price Guarantee',
    description: 'Find a lower price? We\'ll match it and give you 10% off.',
  },
  {
    icon: Clock,
    title: 'Instant Confirmation',
    description: 'Get immediate booking confirmation with real-time availability.',
  },
  {
    icon: Headphones,
    title: '24/7 Support',
    description: 'Our support team is always available to help with your booking.',
  },
  {
    icon: BadgeCheck,
    title: 'Free Cancellation',
    description: 'Most properties offer free cancellation up to 48 hours before check-in.',
  },
  {
    icon: Percent,
    title: 'Exclusive Deals',
    description: 'Access member-only discounts and seasonal offers.',
  },
];

export const WhyChooseUs = () => {
  return (
    <section className="py-24 bg-secondary/30">
      <div className="container mx-auto px-4">
        <div className="text-center mb-16">
          <span className="text-label text-primary mb-4 block">Why Bapu's Booking</span>
          <h2 className="heading-section text-foreground mb-4">
            The Trusted Way to Book
          </h2>
          <p className="text-body max-w-2xl mx-auto">
            Join thousands of travelers who choose us for hassle-free bookings 
            and unforgettable stays across India.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {features.map((feature, index) => (
            <div
              key={feature.title}
              className="group p-8 rounded-2xl bg-card border border-border hover:border-primary hover:shadow-soft transition-all animate-fade-in-up"
              style={{ animationDelay: `${index * 100}ms` }}
            >
              <div className="w-14 h-14 rounded-xl bg-primary/10 flex items-center justify-center mb-6 group-hover:bg-primary/20 transition-colors">
                <feature.icon className="w-7 h-7 text-primary" />
              </div>
              <h3 className="heading-card text-foreground mb-3">{feature.title}</h3>
              <p className="text-body text-muted-foreground">{feature.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
