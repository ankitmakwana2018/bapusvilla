import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { format } from 'date-fns';
import { useAuth } from '@/contexts/AuthContext';
import { usePropertyForm } from '@/hooks/usePropertyForm';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { ChevronLeft, ChevronRight, Check, Loader2, Building2 } from 'lucide-react';
import PropertyBasicInfo from '@/components/property-form/PropertyBasicInfo';
import PropertyPhotos from '@/components/property-form/PropertyPhotos';
import PropertyAmenities from '@/components/property-form/PropertyAmenities';
import PropertyRoomTypes from '@/components/property-form/PropertyRoomTypes';

const steps = [
  { number: 1, title: 'Basic Info' },
  { number: 2, title: 'Photos' },
  { number: 3, title: 'Amenities' },
  { number: 4, title: 'Room Types' },
];

const ListProperty = () => {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    formData,
    currentStep,
    totalSteps,
    updateFormData,
    nextStep,
    prevStep,
    goToStep,
    addRoomType,
    updateRoomType,
    removeRoomType,
    addGalleryImage,
    removeGalleryImage,
    setCoverImage,
    toggleAmenity,
    resetForm,
  } = usePropertyForm();

  useEffect(() => {
    if (!authLoading && !user) {
      navigate('/auth?type=owner');
    }
  }, [user, authLoading, navigate]);

  const validateStep = (step: number): boolean => {
    switch (step) {
      case 1:
        return !!(
          formData.name &&
          formData.description &&
          formData.address &&
          formData.city &&
          formData.country
        );
      case 2:
        return !!formData.coverImage;
      case 3:
        return true; // Amenities are optional
      case 4:
        return formData.roomTypes.length > 0;
      default:
        return true;
    }
  };

  const uploadImage = async (file: File, path: string): Promise<string | null> => {
    const { data, error } = await supabase.storage
      .from('property-images')
      .upload(path, file, { upsert: true });

    if (error) {
      console.error('Upload error:', error);
      return null;
    }

    const { data: urlData } = supabase.storage
      .from('property-images')
      .getPublicUrl(data.path);

    return urlData.publicUrl;
  };

  const handleSubmit = async () => {
    if (!user) return;

    setIsSubmitting(true);

    try {
      // Upload cover image
      let coverImageUrl: string | null = null;
      if (formData.coverImage) {
        coverImageUrl = await uploadImage(
          formData.coverImage,
          `${user.id}/${Date.now()}-cover.jpg`
        );
      }

      // Create property
      const { data: property, error: propertyError } = await supabase
        .from('properties')
        .insert({
          owner_id: user.id,
          name: formData.name,
          description: formData.description,
          property_type: formData.propertyType,
          address: formData.address,
          city: formData.city,
          state: formData.state,
          country: formData.country,
          zip_code: formData.zipCode,
          google_map_link: formData.googleMapLink || null,
          contact_email: formData.contactEmail || null,
          contact_phone: formData.contactPhone || null,
          cover_image: coverImageUrl,
          status: 'pending',
          is_published: false,
        })
        .select()
        .single();

      if (propertyError) throw propertyError;

      // Upload gallery images
      for (let i = 0; i < formData.galleryImages.length; i++) {
        const img = formData.galleryImages[i];
        const imageUrl = await uploadImage(
          img.file,
          `${user.id}/${property.id}/gallery-${i}.jpg`
        );

        if (imageUrl) {
          await supabase.from('property_images').insert({
            property_id: property.id,
            image_url: imageUrl,
            display_order: i,
            is_primary: i === 0,
          });
        }
      }

      // Add amenities
      if (formData.amenities.length > 0) {
        const amenityInserts = formData.amenities.map((amenityId) => ({
          property_id: property.id,
          amenity_id: amenityId,
        }));
        await supabase.from('property_amenities').insert(amenityInserts);
      }

      // Add room types
      for (const room of formData.roomTypes) {
        let roomImageUrl: string | null = null;
        if (room.imageFile) {
          roomImageUrl = await uploadImage(
            room.imageFile,
            `${user.id}/${property.id}/room-${room.id}.jpg`
          );
        }

        const { data: roomType, error: roomError } = await supabase
          .from('room_types')
          .insert({
            property_id: property.id,
            name: room.name,
            description: room.description,
            base_price: room.basePrice,
            max_occupancy: room.maxOccupancy,
            extra_bed_price: room.extraBedPrice,
            meal_options: room.mealOptions,
            bed_type: room.bedType,
            room_size: room.roomSize,
            total_rooms: room.totalRooms,
            image_url: roomImageUrl,
          })
          .select()
          .single();

        if (roomError) throw roomError;

        // Add date-wise pricing for this room
        if (room.datePricing && room.datePricing.length > 0) {
          const pricingInserts = room.datePricing.map((dp) => ({
            room_type_id: roomType.id,
            start_date: format(dp.startDate, 'yyyy-MM-dd'),
            end_date: format(dp.endDate, 'yyyy-MM-dd'),
            price: dp.price,
            label: dp.label,
          }));
          await supabase.from('room_pricing').insert(pricingInserts);
        }
      }

      // Assign property owner role
      await supabase.from('user_roles').insert({
        user_id: user.id,
        role: 'property_owner',
      });

      toast({
        title: 'Property submitted!',
        description:
          'Your property has been submitted for review. We\'ll notify you once it\'s approved.',
      });

      resetForm();
      navigate('/');
    } catch (error: any) {
      console.error('Error submitting property:', error);
      toast({
        title: 'Submission failed',
        description: error.message || 'Failed to submit property. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-muted/30">
      {/* Header */}
      <header className="border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 sticky top-0 z-50">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <a href="/" className="flex items-center gap-2 text-xl font-display font-bold text-primary">
            <Building2 className="h-6 w-6" />
            BapusVilla
          </a>
          <Button variant="ghost" onClick={() => navigate('/')}>
            Exit
          </Button>
        </div>
      </header>

      <div className="container mx-auto px-4 py-8 max-w-3xl">
        {/* Progress Steps */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            {steps.map((step, index) => (
              <div key={step.number} className="flex min-w-0 items-center">
                <button
                  onClick={() => goToStep(step.number)}
                  disabled={step.number > currentStep + 1}
                  className={`flex items-center gap-2 ${
                    step.number <= currentStep
                      ? 'text-primary'
                      : 'text-muted-foreground'
                  }`}
                >
                  <div
                    className={`w-10 h-10 shrink-0 rounded-full flex items-center justify-center text-sm font-medium transition-colors ${
                      step.number < currentStep
                        ? 'bg-primary text-primary-foreground'
                        : step.number === currentStep
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-muted text-muted-foreground'
                    }`}
                  >
                    {step.number < currentStep ? (
                      <Check className="h-5 w-5" />
                    ) : (
                      step.number
                    )}
                  </div>
                  <span className="hidden sm:inline text-sm font-medium">
                    {step.title}
                  </span>
                </button>
                {index < steps.length - 1 && (
                  <div
                    className={`w-4 sm:w-24 h-0.5 mx-1 sm:mx-2 ${
                      step.number < currentStep ? 'bg-primary' : 'bg-muted'
                    }`}
                  />
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Form Content */}
        <div className="bg-card border rounded-xl p-4 sm:p-6 md:p-8 shadow-lg">
          {currentStep === 1 && (
            <PropertyBasicInfo formData={formData} updateFormData={updateFormData} />
          )}
          {currentStep === 2 && (
            <PropertyPhotos
              formData={formData}
              setCoverImage={setCoverImage}
              addGalleryImage={addGalleryImage}
              removeGalleryImage={removeGalleryImage}
            />
          )}
          {currentStep === 3 && (
            <PropertyAmenities formData={formData} toggleAmenity={toggleAmenity} />
          )}
          {currentStep === 4 && (
            <PropertyRoomTypes
              formData={formData}
              addRoomType={addRoomType}
              updateRoomType={updateRoomType}
              removeRoomType={removeRoomType}
            />
          )}
        </div>

        {/* Navigation Buttons */}
        <div className="flex justify-between mt-8">
          <Button
            variant="outline"
            onClick={prevStep}
            disabled={currentStep === 1}
            className="gap-2"
          >
            <ChevronLeft className="h-4 w-4" />
            Previous
          </Button>

          {currentStep < totalSteps ? (
            <Button
              onClick={nextStep}
              disabled={!validateStep(currentStep)}
              className="gap-2"
            >
              Next
              <ChevronRight className="h-4 w-4" />
            </Button>
          ) : (
            <Button
              onClick={handleSubmit}
              disabled={!validateStep(currentStep) || isSubmitting}
              className="gap-2"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Submitting...
                </>
              ) : (
                <>
                  Submit Property
                  <Check className="h-4 w-4" />
                </>
              )}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};

export default ListProperty;
