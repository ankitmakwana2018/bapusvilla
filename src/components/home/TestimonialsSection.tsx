import { useState } from 'react';
import { Star, ChevronLeft, ChevronRight, Quote } from 'lucide-react';
import { Button } from '@/components/ui/button';

const testimonials = [
  {
    id: 1,
    name: 'Priya Sharma',
    location: 'Mumbai, India',
    avatar: 'PS',
    rating: 5,
    text: "An absolutely magical experience! The villa exceeded all our expectations. The private pool, the sunset views, and the impeccable service made our anniversary unforgettable. We're already planning our return.",
  },
  {
    id: 2,
    name: 'James & Emily Chen',
    location: 'Singapore',
    avatar: 'JE',
    rating: 5,
    text: "We've stayed at many luxury resorts worldwide, but Bapu's Villa stands out. The attention to detail, the warm hospitality, and the stunning location make it truly special. The kids loved the pool!",
  },
  {
    id: 3,
    name: 'Marco Rossi',
    location: 'Milan, Italy',
    avatar: 'MR',
    rating: 5,
    text: 'Perfetto! The fusion of traditional Goan architecture with modern luxury is remarkable. The in-villa chef prepared the most amazing seafood dinner. A perfect retreat for peace and relaxation.',
  },
  {
    id: 4,
    name: 'Sarah Thompson',
    location: 'London, UK',
    avatar: 'ST',
    rating: 5,
    text: "From the airport pickup to the farewell, everything was seamless. The concierge arranged incredible experiences - from beach yoga to a private boat tour. Can't wait to come back!",
  },
];

export const TestimonialsSection = () => {
  const [currentIndex, setCurrentIndex] = useState(0);

  const nextSlide = () => {
    setCurrentIndex((prev) => (prev + 1) % testimonials.length);
  };

  const prevSlide = () => {
    setCurrentIndex((prev) => (prev - 1 + testimonials.length) % testimonials.length);
  };

  const currentTestimonial = testimonials[currentIndex];

  return (
    <section className="py-24 bg-accent text-accent-foreground overflow-hidden">
      <div className="container mx-auto px-4">
        {/* Section Header */}
        <div className="text-center max-w-2xl mx-auto mb-16">
          <span className="text-label text-gold mb-4 block">Guest Stories</span>
          <h2 className="heading-section mb-6">
            What Our Guests Say
          </h2>
          <p className="text-accent-foreground/80">
            Don't just take our word for it. Hear from travelers who have experienced
            the Bapu's Villa difference.
          </p>
        </div>

        {/* Testimonial Carousel */}
        <div className="max-w-4xl mx-auto">
          <div className="relative">
            {/* Quote Icon */}
            <Quote className="absolute -top-4 -left-4 w-16 h-16 text-gold/20" />

            {/* Testimonial Card */}
            <div className="bg-accent-foreground/5 backdrop-blur-sm rounded-2xl p-8 md:p-12 relative">
              {/* Stars */}
              <div className="flex items-center gap-1 mb-6">
                {[...Array(currentTestimonial.rating)].map((_, i) => (
                  <Star key={i} className="w-5 h-5 fill-gold text-gold" />
                ))}
              </div>

              {/* Text */}
              <blockquote className="font-serif text-xl md:text-2xl leading-relaxed mb-8">
                "{currentTestimonial.text}"
              </blockquote>

              {/* Author */}
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-full bg-primary flex items-center justify-center text-primary-foreground font-medium">
                  {currentTestimonial.avatar}
                </div>
                <div>
                  <p className="font-medium text-lg">{currentTestimonial.name}</p>
                  <p className="text-accent-foreground/60">{currentTestimonial.location}</p>
                </div>
              </div>
            </div>

            {/* Navigation */}
            <div className="flex items-center justify-center gap-4 mt-8">
              <button
                onClick={prevSlide}
                className="p-3 rounded-full bg-accent-foreground/10 hover:bg-accent-foreground/20 transition-colors"
                aria-label="Previous testimonial"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>

              {/* Dots */}
              <div className="flex items-center gap-2">
                {testimonials.map((_, index) => (
                  <button
                    key={index}
                    onClick={() => setCurrentIndex(index)}
                    className={`w-2 h-2 rounded-full transition-all ${
                      index === currentIndex
                        ? 'w-8 bg-gold'
                        : 'bg-accent-foreground/30 hover:bg-accent-foreground/50'
                    }`}
                    aria-label={`Go to testimonial ${index + 1}`}
                  />
                ))}
              </div>

              <button
                onClick={nextSlide}
                className="p-3 rounded-full bg-accent-foreground/10 hover:bg-accent-foreground/20 transition-colors"
                aria-label="Next testimonial"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
