import { useState } from 'react';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { X, ChevronLeft, ChevronRight } from 'lucide-react';
import roomDeluxe from '@/assets/room-deluxe.jpg';
import roomSuite from '@/assets/room-suite.jpg';
import roomFamily from '@/assets/room-family.jpg';
import heroImage from '@/assets/hero-villa.jpg';

const galleryImages = [
  { id: 1, src: heroImage, alt: 'Villa exterior with infinity pool', category: 'exterior' },
  { id: 2, src: roomDeluxe, alt: 'Deluxe room interior', category: 'rooms' },
  { id: 3, src: roomSuite, alt: 'Pool suite with ocean view', category: 'rooms' },
  { id: 4, src: roomFamily, alt: 'Family villa at night', category: 'exterior' },
  { id: 5, src: heroImage, alt: 'Sunset view from pool', category: 'views' },
  { id: 6, src: roomDeluxe, alt: 'Traditional bedroom design', category: 'rooms' },
  { id: 7, src: roomSuite, alt: 'Living area with pool access', category: 'amenities' },
  { id: 8, src: roomFamily, alt: 'Private pool and garden', category: 'amenities' },
];

const categories = ['all', 'exterior', 'rooms', 'amenities', 'views'];

const Gallery = () => {
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [lightboxImage, setLightboxImage] = useState<number | null>(null);

  const filteredImages = galleryImages.filter(
    (img) => selectedCategory === 'all' || img.category === selectedCategory
  );

  const openLightbox = (index: number) => setLightboxImage(index);
  const closeLightbox = () => setLightboxImage(null);

  const nextImage = () => {
    if (lightboxImage !== null) {
      setLightboxImage((lightboxImage + 1) % filteredImages.length);
    }
  };

  const prevImage = () => {
    if (lightboxImage !== null) {
      setLightboxImage((lightboxImage - 1 + filteredImages.length) % filteredImages.length);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <Header />
      
      <main className="pt-24">
        {/* Page Header */}
        <section className="py-16 bg-secondary/30">
          <div className="container mx-auto px-4 text-center">
            <span className="text-label text-primary mb-4 block">Visual Journey</span>
            <h1 className="heading-section text-foreground mb-6">
              Our Gallery
            </h1>
            <p className="text-body max-w-2xl mx-auto">
              Take a visual tour of our stunning properties, breathtaking views, 
              and world-class amenities.
            </p>
          </div>
        </section>

        {/* Category Filter */}
        <section className="py-8 border-b border-border">
          <div className="container mx-auto px-4">
            <div className="flex items-center justify-center gap-2 flex-wrap">
              {categories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-4 py-2 rounded-full text-sm font-medium capitalize transition-all ${
                    selectedCategory === cat
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-secondary text-secondary-foreground hover:bg-secondary/80'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Gallery Grid */}
        <section className="py-12">
          <div className="container mx-auto px-4">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredImages.map((image, index) => (
                <div
                  key={image.id}
                  onClick={() => openLightbox(index)}
                  className="group relative aspect-[4/3] rounded-xl overflow-hidden cursor-pointer hover-lift animate-fade-in-up"
                  style={{ animationDelay: `${index * 50}ms` }}
                >
                  <img
                    src={image.src}
                    alt={image.alt}
                    className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                  />
                  <div className="absolute inset-0 bg-charcoal/0 group-hover:bg-charcoal/30 transition-colors duration-300" />
                  <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                    <span className="px-4 py-2 bg-primary-foreground/20 backdrop-blur-sm rounded-full text-primary-foreground text-sm font-medium">
                      View Image
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Lightbox */}
        {lightboxImage !== null && (
          <div className="fixed inset-0 z-50 bg-charcoal/95 flex items-center justify-center">
            <button
              onClick={closeLightbox}
              className="absolute top-6 right-6 p-2 rounded-full bg-primary-foreground/10 hover:bg-primary-foreground/20 text-primary-foreground transition-colors"
            >
              <X className="w-6 h-6" />
            </button>

            <button
              onClick={prevImage}
              className="absolute left-6 p-3 rounded-full bg-primary-foreground/10 hover:bg-primary-foreground/20 text-primary-foreground transition-colors"
            >
              <ChevronLeft className="w-6 h-6" />
            </button>

            <img
              src={filteredImages[lightboxImage].src}
              alt={filteredImages[lightboxImage].alt}
              className="max-w-[90vw] max-h-[85vh] object-contain rounded-lg"
            />

            <button
              onClick={nextImage}
              className="absolute right-6 p-3 rounded-full bg-primary-foreground/10 hover:bg-primary-foreground/20 text-primary-foreground transition-colors"
            >
              <ChevronRight className="w-6 h-6" />
            </button>

            <div className="absolute bottom-6 left-1/2 -translate-x-1/2 text-primary-foreground/80 text-sm">
              {lightboxImage + 1} / {filteredImages.length}
            </div>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
};

export default Gallery;
