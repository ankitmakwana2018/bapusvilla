import { readMealOptions } from '@/lib/mealPricing';
import { saveRoomPricing } from '@/lib/roomPricing';
import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import PropertyBasicInfo from '@/components/property-form/PropertyBasicInfo';
import PropertyPhotos from '@/components/property-form/PropertyPhotos';
import PropertyAmenities from '@/components/property-form/PropertyAmenities';
import PropertyRoomTypes from '@/components/property-form/PropertyRoomTypes';
import { usePropertyForm, RoomType, DatePricing } from '@/hooks/usePropertyForm';

const STEPS = [
  { id: 1, title: 'Basic Info' },
  { id: 2, title: 'Photos' },
  { id: 3, title: 'Amenities' },
  { id: 4, title: 'Room Types' },
];

export default function AdminPropertyEdit() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();
  const [currentStep, setCurrentStep] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [existingRoomIds, setExistingRoomIds] = useState<string[]>([]);

  const {
    formData,
    updateFormData,
    addRoomType,
    updateRoomType,
    removeRoomType,
    addGalleryImage,
    removeGalleryImage,
    setCoverImage,
    toggleAmenity,
  } = usePropertyForm();

  useEffect(() => {
    if (id) {
      loadProperty();
    }
  }, [id]);

  const loadProperty = async () => {
    if (!id) return;

    try {
      // Fetch property details
      const { data: property, error: propertyError } = await supabase
        .from('properties')
        .select('*')
        .eq('id', id)
        .single();

      if (propertyError) throw propertyError;

      // Fetch property amenities
      const { data: propertyAmenities } = await supabase
        .from('property_amenities')
        .select('amenity_id')
        .eq('property_id', id);

      // Fetch property images
      const { data: propertyImages } = await supabase
        .from('property_images')
        .select('*')
        .eq('property_id', id)
        .order('display_order');

      // Fetch room types
      const { data: roomTypes } = await supabase
        .from('room_types')
        .select('*')
        .eq('property_id', id);
      const { data: pricingRows } = await supabase
        .from('room_pricing')
        .select('*')
        .in('room_type_id', (roomTypes || []).map(r => r.id));

      setExistingRoomIds((roomTypes || []).map(room => room.id));

      // Update form data
      updateFormData({
        name: property.name,
        description: property.description || '',
        propertyType: property.property_type,
        address: property.address,
        city: property.city,
        state: property.state || '',
        country: property.country,
        zipCode: property.zip_code || '',
        googleMapLink: property.google_map_link || '',
        contactEmail: property.contact_email || '',
        contactPhone: property.contact_phone || '',
        coverImagePreview: property.cover_image || undefined,
        amenities: propertyAmenities?.map(a => a.amenity_id) || [],
        roomTypes: (roomTypes || []).map(room => ({
          id: room.id,
          name: room.name,
          description: room.description || '',
          basePrice: room.base_price,
          maxOccupancy: room.max_occupancy,
          extraBedPrice: Number(room.extra_bed_price),
          mealOptions: readMealOptions(room.meal_options),
          bedType: room.bed_type || 'Double Bed',
          roomSize: room.room_size || '',
          totalRooms: room.total_rooms,
          imagePreview: room.image_url || undefined,
          datePricing: (pricingRows || []).filter(p => p.room_type_id === room.id).map(p => ({
            id: p.id,
            startDate: new Date(p.start_date + 'T00:00:00'),
            endDate: new Date(p.end_date + 'T00:00:00'),
            price: Number(p.price),
            label: p.label || '',
          })),
        })),
      });
    } catch (error) {
      console.error('Error loading property:', error);
      toast({
        title: 'Error',
        description: 'Failed to load property details',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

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

  const uploadImage = async (file: File, folder: string): Promise<string | null> => {
    const fileExt = file.name.split('.').pop();
    const fileName = `${user?.id}/${folder}/${crypto.randomUUID()}.${fileExt}`;

    const { error } = await supabase.storage
      .from('property-images')
      .upload(fileName, file);

    if (error) {
      console.error('Upload error:', error);
      return null;
    }

    const { data } = supabase.storage
      .from('property-images')
      .getPublicUrl(fileName);

    return data.publicUrl;
  };

  const handleSubmit = async () => {
    if (!user || !id) return;

    setIsSubmitting(true);

    try {
      const { data: before } = await supabase.from('properties').select('status, is_published').eq('id', id).maybeSingle();
      const wasApproved = !!before && (before.is_published || before.status === 'approved');

      // Upload new cover image if changed
      let coverImageUrl = formData.coverImagePreview;
      if (formData.coverImage) {
        const uploadedUrl = await uploadImage(formData.coverImage, 'covers');
        if (uploadedUrl) coverImageUrl = uploadedUrl;
      }

      // Update property
      const { error: propertyError } = await supabase
        .from('properties')
        .update({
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
        })
        .eq('id', id);

      if (propertyError) throw propertyError;

      // Update amenities - delete existing and insert new
      await supabase
        .from('property_amenities')
        .delete()
        .eq('property_id', id);

      if (formData.amenities.length > 0) {
        const amenityInserts = formData.amenities.map(amenityId => ({
          property_id: id,
          amenity_id: amenityId,
        }));

        await supabase.from('property_amenities').insert(amenityInserts);
      }

      // Upload new gallery images
      for (const img of formData.galleryImages) {
        const imageUrl = await uploadImage(img.file, 'gallery');
        if (imageUrl) {
          await supabase.from('property_images').insert({
            property_id: id,
            image_url: imageUrl,
          });
        }
      }

      // Update room types
      for (const room of formData.roomTypes) {
        let roomImageUrl = room.imagePreview;
        if (room.imageFile) {
          const uploadedUrl = await uploadImage(room.imageFile, 'rooms');
          if (uploadedUrl) roomImageUrl = uploadedUrl;
        }

        // Check if room exists (has a valid UUID)
        const isExistingRoom = existingRoomIds.includes(room.id);

        if (isExistingRoom) {
          // Update existing room
          const { error: roomError } = await supabase
            .from('room_types')
            .update({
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
            .eq('id', room.id);
          if (roomError) throw roomError;
          await saveRoomPricing(room.id, room.datePricing);
        } else {
          // Insert new room
          const { data: newRoom, error: roomError } = await supabase.from('room_types').insert({
            property_id: id,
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
          }).select('id').single();
          if (roomError) throw roomError;
          if (newRoom) await saveRoomPricing(newRoom.id, room.datePricing);
        }
      }

      // An owner's price change on an approved listing sends it back to the admin for review.
      const { data: saved } = await supabase.from('properties').select('status, is_published').eq('id', id).maybeSingle();
      const sentForReview = wasApproved && saved?.status === 'pending' && !saved.is_published;
      toast(sentForReview ? {
        title: 'Sent for admin approval',
        description: 'Your price changes were saved. The property is hidden from guests until an admin approves the new prices.',
      } : {
        title: 'Property updated',
        description: 'Your property has been updated successfully!',
      });

      navigate('/admin/properties');
    } catch (error) {
      console.error('Error updating property:', error);
      toast({
        title: 'Error',
        description: 'Failed to update property. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const renderStep = () => {
    switch (currentStep) {
      case 1:
        return (
          <PropertyBasicInfo formData={formData} updateFormData={updateFormData} />
        );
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
          <PropertyAmenities formData={formData} toggleAmenity={toggleAmenity} />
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

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" asChild>
              <Link to="/admin/properties">
                <ArrowLeft className="w-4 h-4" />
              </Link>
            </Button>
            <div>
              <CardTitle>Edit Property</CardTitle>
              <p className="text-sm text-muted-foreground mt-1">
                Update your property details
              </p>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {/* Progress Steps */}
          <div className="flex justify-between gap-1 mb-8 overflow-x-auto">
            {STEPS.map((step) => (
              <button
                key={step.id}
                onClick={() => setCurrentStep(step.id)}
                className={`flex-1 min-w-[88px] text-center pb-4 border-b-2 transition-colors ${
                  currentStep >= step.id
                    ? 'border-primary text-primary'
                    : 'border-border text-muted-foreground'
                }`}
              >
                <span className="text-sm font-medium">{step.title}</span>
              </button>
            ))}
          </div>

          {/* Form Content */}
          <div className="min-h-[400px]">{renderStep()}</div>

          {/* Navigation */}
          <div className="flex justify-between mt-8 pt-6 border-t">
            <Button
              variant="outline"
              onClick={handleBack}
              disabled={currentStep === 1}
            >
              Back
            </Button>
            {currentStep < STEPS.length ? (
              <Button onClick={handleNext}>Continue</Button>
            ) : (
              <Button onClick={handleSubmit} disabled={isSubmitting}>
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Saving...
                  </>
                ) : (
                  'Save Changes'
                )}
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
