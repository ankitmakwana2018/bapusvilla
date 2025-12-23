import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import heroImage from '@/assets/hero-villa.jpg';
import { Award, Users, MapPin, Heart } from 'lucide-react';

const stats = [
  { icon: Award, value: '10+', label: 'Years of Excellence' },
  { icon: Users, value: '5000+', label: 'Happy Guests' },
  { icon: MapPin, value: '15+', label: 'Luxury Villas' },
  { icon: Heart, value: '4.9', label: 'Guest Rating' },
];

const About = () => {
  return (
    <div className="min-h-screen bg-background">
      <Header />
      
      <main className="pt-24">
        {/* Hero Section */}
        <section className="relative py-32 overflow-hidden">
          <div className="absolute inset-0">
            <img
              src={heroImage}
              alt="Bapu's Villa overview"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-charcoal/60" />
          </div>
          <div className="container mx-auto px-4 relative z-10 text-center">
            <span className="text-label text-gold mb-4 block">Our Story</span>
            <h1 className="heading-display text-primary-foreground mb-6 max-w-4xl mx-auto">
              Creating Unforgettable Memories Since 2014
            </h1>
          </div>
        </section>

        {/* Story Section */}
        <section className="py-20">
          <div className="container mx-auto px-4">
            <div className="max-w-3xl mx-auto text-center">
              <h2 className="heading-section text-foreground mb-8">
                Welcome to Bapu's Villa
              </h2>
              <div className="space-y-6 text-body">
                <p>
                  Nestled along the pristine beaches of North Goa, Bapu's Villa began as a 
                  dream to create a sanctuary where travelers could experience the true essence 
                  of Goan hospitality combined with world-class luxury.
                </p>
                <p>
                  Founded by the Bapu family in 2014, our collection of handpicked villas has 
                  grown from a single property to over 15 exclusive estates, each offering its 
                  own unique character while maintaining the warmth and personal touch that 
                  defines our brand.
                </p>
                <p>
                  We believe that a stay with us should be more than just accommodation—it 
                  should be a transformative experience. From the moment you arrive, our 
                  dedicated team works tirelessly to anticipate your needs and exceed your 
                  expectations at every turn.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Stats Section */}
        <section className="py-16 bg-secondary/30">
          <div className="container mx-auto px-4">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-8">
              {stats.map((stat, index) => (
                <div
                  key={stat.label}
                  className="text-center animate-fade-in-up"
                  style={{ animationDelay: `${index * 100}ms` }}
                >
                  <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto mb-4">
                    <stat.icon className="w-8 h-8 text-primary" />
                  </div>
                  <p className="text-4xl font-serif font-bold text-foreground mb-2">
                    {stat.value}
                  </p>
                  <p className="text-muted-foreground">{stat.label}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Values Section */}
        <section className="py-20">
          <div className="container mx-auto px-4">
            <div className="text-center mb-16">
              <span className="text-label text-primary mb-4 block">Our Philosophy</span>
              <h2 className="heading-section text-foreground">
                What Sets Us Apart
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              <div className="p-8 rounded-2xl bg-card shadow-soft text-center hover-lift">
                <h3 className="heading-card text-foreground mb-4">Authentic Hospitality</h3>
                <p className="text-muted-foreground">
                  Experience genuine Goan warmth with our family-style service that makes 
                  every guest feel like part of our extended family.
                </p>
              </div>
              <div className="p-8 rounded-2xl bg-card shadow-soft text-center hover-lift">
                <h3 className="heading-card text-foreground mb-4">Curated Experiences</h3>
                <p className="text-muted-foreground">
                  From private beach dinners to heritage walks, we craft bespoke experiences 
                  that reveal the soul of Goa.
                </p>
              </div>
              <div className="p-8 rounded-2xl bg-card shadow-soft text-center hover-lift">
                <h3 className="heading-card text-foreground mb-4">Sustainable Luxury</h3>
                <p className="text-muted-foreground">
                  We're committed to preserving Goa's natural beauty through eco-friendly 
                  practices without compromising on comfort.
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
};

export default About;
