import { Link } from 'react-router-dom';
import { ArrowRight, Phone } from 'lucide-react';
import { Button } from '@/components/ui/button';

export const CTASection = () => {
  return (
    <section className="py-24 bg-gradient-to-br from-primary/10 via-background to-gold/10">
      <div className="container mx-auto px-4">
        <div className="max-w-4xl mx-auto text-center">
          {/* Decorative Element */}
          <div className="divider-ornament mb-8">
            <span className="text-label text-primary px-4">Start Your Journey</span>
          </div>

          <h2 className="heading-section text-foreground mb-6">
            Ready to Experience Paradise?
          </h2>

          <p className="text-body max-w-2xl mx-auto mb-10">
            Book your dream villa today and let us create an unforgettable experience
            tailored just for you. Our team is ready to assist with your perfect getaway.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Button variant="hero" size="xl" asChild>
              <Link to="/properties">
                Book Your Stay
                <ArrowRight className="w-5 h-5 ml-2" />
              </Link>
            </Button>
            <Button variant="luxury-outline" size="xl" asChild>
              <a href="tel:+919876543210">
                <Phone className="w-5 h-5 mr-2" />
                Call Us Now
              </a>
            </Button>
          </div>

          {/* Trust Badges */}
          <div className="flex flex-wrap items-center justify-center gap-8 mt-16 text-muted-foreground">
            <div className="flex items-center gap-2">
              <span className="text-3xl font-serif font-bold text-foreground">500+</span>
              <span className="text-sm">Happy Guests</span>
            </div>
            <div className="w-px h-8 bg-border hidden sm:block" />
            <div className="flex items-center gap-2">
              <span className="text-3xl font-serif font-bold text-foreground">4.9</span>
              <span className="text-sm">Average Rating</span>
            </div>
            <div className="w-px h-8 bg-border hidden sm:block" />
            <div className="flex items-center gap-2">
              <span className="text-3xl font-serif font-bold text-foreground">15+</span>
              <span className="text-sm">Luxury Villas</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
