import { saveRoomPricing } from '@/lib/roomPricing';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import PropertyBasicInfo from '@/components/property-form/PropertyBasicInfo';
import PropertyPhotos from '@/components/property-form/PropertyPhotos';
import PropertyAmenities from '@/components/property-form/PropertyAmenities';
import PropertyRoomTypes from '@/components/property-form/PropertyRoomTypes';
import { usePropertyForm } from '@/hooks/usePropertyForm';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';

const STEPS = [
  { id: 1, title: 'Basic Info' },
  { id: 2, title: 'Photos' },
  { id: 3, title: 'Amenities' },
  { id: 4, title: 'Room Types' },
];

export default function AdminPropertyNew() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { user } = useAuth();
  const [currentStep, setCurrentStep] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { 
    formData, 
    updateFormData, 
    resetForm,
    setCoverImage,
    addGalleryImage,
    removeGalleryImage,
    toggleAmenity,
    addRoomType,
    updateRoomType,
    removeRoomType
  } = usePropertyForm();

  const handleNext = () => {
    if (currentStep < STEPS.length) {
      setCurrentStep(currentStep + 1);
    }
  };

  const handleBack = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  const handleSubmit = async () => {
    if (!user) return;
    setIsSubmitting(true);

    try {
      // Upload cover image
      let coverImageUrl = '';
      if (formData.coverImage) {
        const fileExt = formData.coverImage.name.split('.').pop();
        const fileName = `${user.id}/${Date.now()}-cover.${fileExt}`;
        
        const { error: uploadError, data } = await supabase.storage
          .from('property-images')
          .upload(fileName, formData.coverImage);

        if (uploadError) throw uploadError;

        const { data: { publicUrl } } = supabase.storage
          .from('property-images')
          .getPublicUrl(fileName);
        
        coverImageUrl = publicUrl;
      }

      // Create property
      const { data: property, error: propertyError } = await supabase
        .from('properties')
        .insert({
          owner_id: user.id,
          name: formData.name,
          property_type: formData.propertyType,
          description: formData.description,
          address: formData.address,
          city: formData.city,
          state: formData.state,
          country: formData.country,
          zip_code: formData.zipCode,
          google_map_link: formData.googleMapLink || null,
          contact_email: formData.contactEmail || null,
          contact_phone: formData.contactPhone || null,
          cover_image: coverImageUrl,
          is_published: true,
          status: 'approved'
        })
        .select()
        .single();

      if (propertyError) throw propertyError;

      // Upload gallery images
      for (const img of formData.galleryImages) {
        const fileExt = img.file.name.split('.').pop();
        const fileName = `${user.id}/${property.id}/${Date.now()}-${Math.random().toString(36).slice(2)}.${fileExt}`;
        
        const { error: uploadError } = await supabase.storage
          .from('property-images')
          .upload(fileName, img.file);

        if (!uploadError) {
          const { data: { publicUrl } } = supabase.storage
            .from('property-images')
            .getPublicUrl(fileName);

          await supabase.from('property_images').insert({
            property_id: property.id,
            image_url: publicUrl
          });
        }
      }

      // Add amenities
      for (const amenityId of formData.amenities) {
        await supabase.from('property_amenities').insert({
          property_id: property.id,
          amenity_id: amenityId
        });
      }

      // Add room types
      for (const room of formData.roomTypes) {
        let roomImageUrl = '';
        if (room.imageFile) {
          const fileExt = room.imageFile.name.split('.').pop();
          const fileName = `${user.id}/${property.id}/rooms/${Date.now()}.${fileExt}`;
          
          const { error: uploadError } = await supabase.storage
            .from('property-images')
            .upload(fileName, room.imageFile);

          if (!uploadError) {
            const { data: { publicUrl } } = supabase.storage
              .from('property-images')
              .getPublicUrl(fileName);
            roomImageUrl = publicUrl;
          }
        }

        const { data: newRoom, error: roomError } = await supabase.from('room_types').insert({
          property_id: property.id,
          name: room.name,
          description: room.description,
          base_price: room.basePrice,
          max_occupancy: room.maxOccupancy,
            extra_bed_price: room.extraBedPrice,
            meal_options: room.mealOptions,
          total_rooms: room.totalRooms,
          bed_type: room.bedType,
          room_size: room.roomSize,
          image_url: roomImageUrl
        }).select('id').single();
        if (roomError) throw roomError;
        if (newRoom) await saveRoomPricing(newRoom.id, room.datePricing);
      }

      toast({
        title: 'Property created!',
        description: 'Your property has been added successfully.'
      });

      navigate('/admin/properties');
    } catch (error) {
      console.error('Error creating property:', error);
      toast({
        title: 'Error',
        description: 'Failed to create property. Please try again.',
        variant: 'destructive'
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const renderStep = () => {
    switch (currentStep) {
      case 1:
        return <PropertyBasicInfo formData={formData} updateFormData={updateFormData} />;
      case 2:
        return (
          <PropertyPhotos 
            formData={formData} 
            setCoverImage={setCoverImage}
            addGalleryImage={addGalleryImage}
            removeGalleryImage={removeGalleryImage}
          />
        );
      case 3:
        return (
          <PropertyAmenities 
            formData={formData} 
            toggleAmenity={toggleAmenity}
          />
        );
      case 4:
        return (
          <PropertyRoomTypes 
            formData={formData} 
            addRoomType={addRoomType}
            updateRoomType={updateRoomType}
            removeRoomType={removeRoomType}
          />
        );
      default:
        return null;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={() => navigate('/admin/properties')}>
          <ArrowLeft className="w-5 h-5" />
        </Button>
        <div>
          <h1 className="heading-section text-foreground">Add New Property</h1>
          <p className="text-muted-foreground mt-1">
            Step {currentStep} of {STEPS.length}: {STEPS[currentStep - 1].title}
          </p>
        </div>
      </div>

      {/* Progress */}
      <div className="flex gap-2">
        {STEPS.map((step) => (
          <div
            key={step.id}
            className={`flex-1 h-2 rounded-full transition-colors ${
              step.id <= currentStep ? 'bg-primary' : 'bg-muted'
            }`}
          />
        ))}
      </div>

      {/* Form Content */}
      <Card>
        <CardContent className="pt-6">
          {renderStep()}
        </CardContent>
      </Card>

      {/* Navigation */}
      <div className="flex justify-between">
        <Button
          variant="outline"
          onClick={handleBack}
          disabled={currentStep === 1}
        >
          Back
        </Button>

        {currentStep < STEPS.length ? (
          <Button onClick={handleNext}>
            Continue
          </Button>
        ) : (
          <Button onClick={handleSubmit} disabled={isSubmitting}>
            {isSubmitting ? 'Creating...' : 'Create Property'}
          </Button>
        )}
      </div>
    </div>
  );
}
