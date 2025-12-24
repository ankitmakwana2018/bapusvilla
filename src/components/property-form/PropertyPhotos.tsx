import { useCallback } from 'react';
import { PropertyFormData } from '@/hooks/usePropertyForm';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { ImagePlus, X, Star } from 'lucide-react';

interface PropertyPhotosProps {
  formData: PropertyFormData;
  setCoverImage: (file: File) => void;
  addGalleryImage: (file: File) => void;
  removeGalleryImage: (index: number) => void;
}

const PropertyPhotos = ({
  formData,
  setCoverImage,
  addGalleryImage,
  removeGalleryImage,
}: PropertyPhotosProps) => {
  const handleCoverDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      const file = e.dataTransfer.files[0];
      if (file && file.type.startsWith('image/')) {
        setCoverImage(file);
      }
    },
    [setCoverImage]
  );

  const handleGalleryDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      const files = Array.from(e.dataTransfer.files);
      files.forEach((file) => {
        if (file.type.startsWith('image/')) {
          addGalleryImage(file);
        }
      });
    },
    [addGalleryImage]
  );

  return (
    <div className="space-y-8">
      <div className="text-center mb-8">
        <h2 className="text-2xl font-display font-bold text-foreground">Property Photos</h2>
        <p className="text-muted-foreground mt-2">
          High-quality photos help guests choose your property
        </p>
      </div>

      {/* Cover Image */}
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <Star className="h-5 w-5 text-amber-500" />
          <Label className="text-lg font-semibold">Cover Photo *</Label>
        </div>
        <p className="text-sm text-muted-foreground">
          This will be the main image guests see first
        </p>

        <div
          className={`relative border-2 border-dashed rounded-xl p-8 text-center transition-colors ${
            formData.coverImagePreview
              ? 'border-primary/50 bg-primary/5'
              : 'border-muted-foreground/25 hover:border-primary/50'
          }`}
          onDrop={handleCoverDrop}
          onDragOver={(e) => e.preventDefault()}
        >
          {formData.coverImagePreview ? (
            <div className="relative aspect-video max-w-md mx-auto">
              <img
                src={formData.coverImagePreview}
                alt="Cover preview"
                className="w-full h-full object-cover rounded-lg"
              />
              <Button
                type="button"
                variant="destructive"
                size="icon"
                className="absolute top-2 right-2"
                onClick={() => setCoverImage(new File([], ''))}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          ) : (
            <label className="cursor-pointer block">
              <ImagePlus className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <p className="text-foreground font-medium">Click to upload or drag and drop</p>
              <p className="text-sm text-muted-foreground mt-1">
                PNG, JPG or WebP (max 5MB, recommended 1920x1080)
              </p>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) setCoverImage(file);
                }}
              />
            </label>
          )}
        </div>
      </div>

      {/* Gallery Images */}
      <div className="space-y-4">
        <Label className="text-lg font-semibold">Gallery Photos</Label>
        <p className="text-sm text-muted-foreground">
          Add more photos to showcase different areas of your property
        </p>

        <div
          className="border-2 border-dashed rounded-xl p-6 text-center border-muted-foreground/25 hover:border-primary/50 transition-colors"
          onDrop={handleGalleryDrop}
          onDragOver={(e) => e.preventDefault()}
        >
          <label className="cursor-pointer block">
            <ImagePlus className="h-8 w-8 mx-auto text-muted-foreground mb-2" />
            <p className="text-sm text-foreground font-medium">Add more photos</p>
            <p className="text-xs text-muted-foreground mt-1">
              You can select multiple files
            </p>
            <input
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={(e) => {
                const files = Array.from(e.target.files || []);
                files.forEach((file) => addGalleryImage(file));
              }}
            />
          </label>
        </div>

        {formData.galleryImages.length > 0 && (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 mt-4">
            {formData.galleryImages.map((img, index) => (
              <div key={index} className="relative aspect-square group">
                <img
                  src={img.preview}
                  alt={`Gallery ${index + 1}`}
                  className="w-full h-full object-cover rounded-lg"
                />
                <Button
                  type="button"
                  variant="destructive"
                  size="icon"
                  className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity"
                  onClick={() => removeGalleryImage(index)}
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default PropertyPhotos;
