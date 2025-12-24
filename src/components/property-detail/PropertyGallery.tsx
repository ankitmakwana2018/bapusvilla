import { useState } from 'react';
import { ChevronLeft, ChevronRight, X, Expand } from 'lucide-react';
import { Dialog, DialogContent } from '@/components/ui/dialog';

interface PropertyGalleryProps {
  images: string[];
  propertyName: string;
}

export const PropertyGallery = ({ images, propertyName }: PropertyGalleryProps) => {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);

  const goToPrevious = () => {
    setSelectedIndex((prev) => (prev === 0 ? images.length - 1 : prev - 1));
  };

  const goToNext = () => {
    setSelectedIndex((prev) => (prev === images.length - 1 ? 0 : prev + 1));
  };

  return (
    <>
      {/* Main Gallery Grid */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-2 md:gap-3">
        {/* Main Image */}
        <div 
          className="md:col-span-2 md:row-span-2 relative group cursor-pointer rounded-l-2xl overflow-hidden"
          onClick={() => { setSelectedIndex(0); setIsLightboxOpen(true); }}
        >
          <img 
            src={images[0]} 
            alt={`${propertyName} main`}
            className="w-full h-64 md:h-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
          <div className="absolute inset-0 bg-foreground/0 group-hover:bg-foreground/10 transition-colors" />
          <button className="absolute bottom-4 right-4 p-2 rounded-full bg-background/80 backdrop-blur-sm opacity-0 group-hover:opacity-100 transition-opacity">
            <Expand className="w-4 h-4" />
          </button>
        </div>

        {/* Secondary Images */}
        {images.slice(1, 5).map((image, index) => (
          <div 
            key={index}
            className={`relative group cursor-pointer overflow-hidden ${
              index === 1 ? 'rounded-tr-2xl' : ''
            } ${index === 3 ? 'rounded-br-2xl' : ''} hidden md:block`}
            onClick={() => { setSelectedIndex(index + 1); setIsLightboxOpen(true); }}
          >
            <img 
              src={image} 
              alt={`${propertyName} ${index + 2}`}
              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-foreground/0 group-hover:bg-foreground/10 transition-colors" />
            {index === 3 && images.length > 5 && (
              <div className="absolute inset-0 bg-foreground/50 flex items-center justify-center">
                <span className="text-background text-lg font-semibold">+{images.length - 5} more</span>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Lightbox Modal */}
      <Dialog open={isLightboxOpen} onOpenChange={setIsLightboxOpen}>
        <DialogContent className="max-w-6xl w-full h-[90vh] p-0 bg-foreground/95 border-none">
          <div className="relative w-full h-full flex items-center justify-center">
            {/* Close Button */}
            <button 
              onClick={() => setIsLightboxOpen(false)}
              className="absolute top-4 right-4 z-50 p-2 rounded-full bg-background/20 hover:bg-background/40 transition-colors"
            >
              <X className="w-6 h-6 text-background" />
            </button>

            {/* Navigation */}
            <button 
              onClick={goToPrevious}
              className="absolute left-4 z-50 p-3 rounded-full bg-background/20 hover:bg-background/40 transition-colors"
            >
              <ChevronLeft className="w-6 h-6 text-background" />
            </button>
            
            <button 
              onClick={goToNext}
              className="absolute right-4 z-50 p-3 rounded-full bg-background/20 hover:bg-background/40 transition-colors"
            >
              <ChevronRight className="w-6 h-6 text-background" />
            </button>

            {/* Main Image */}
            <img 
              src={images[selectedIndex]} 
              alt={`${propertyName} ${selectedIndex + 1}`}
              className="max-w-full max-h-[80vh] object-contain"
            />

            {/* Image Counter */}
            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 px-4 py-2 rounded-full bg-background/20 text-background text-sm">
              {selectedIndex + 1} / {images.length}
            </div>

            {/* Thumbnails */}
            <div className="absolute bottom-16 left-1/2 -translate-x-1/2 flex gap-2">
              {images.map((image, index) => (
                <button
                  key={index}
                  onClick={() => setSelectedIndex(index)}
                  className={`w-12 h-12 rounded-lg overflow-hidden border-2 transition-all ${
                    index === selectedIndex ? 'border-primary scale-110' : 'border-transparent opacity-60 hover:opacity-100'
                  }`}
                >
                  <img src={image} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
};
