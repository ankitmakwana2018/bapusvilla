import { useState } from 'react';
import type { MealOptions } from '@/lib/mealPricing';

export interface DatePricing {
  id: string;
  startDate: Date;
  endDate: Date;
  price: number;
  label: string;
}

export interface RoomType {
  id: string;
  name: string;
  description: string;
  basePrice: number;
  maxOccupancy: number;
  extraBedPrice: number;
  mealOptions: MealOptions;
  bedType: string;
  roomSize: string;
  totalRooms: number;
  imageFile?: File;
  imagePreview?: string;
  datePricing: DatePricing[];
}

export interface PropertyFormData {
  name: string;
  description: string;
  propertyType: string;
  address: string;
  city: string;
  state: string;
  country: string;
  zipCode: string;
  googleMapLink: string;
  contactEmail: string;
  contactPhone: string;
  coverImage?: File;
  coverImagePreview?: string;
  galleryImages: { file: File; preview: string }[];
  amenities: string[];
  roomTypes: RoomType[];
}

const initialFormData: PropertyFormData = {
  name: '',
  description: '',
  propertyType: 'hotel',
  address: '',
  city: '',
  state: '',
  country: '',
  zipCode: '',
  googleMapLink: '',
  contactEmail: '',
  contactPhone: '',
  galleryImages: [],
  amenities: [],
  roomTypes: [],
};

export const usePropertyForm = () => {
  const [formData, setFormData] = useState<PropertyFormData>(initialFormData);
  const [currentStep, setCurrentStep] = useState(1);
  const totalSteps = 4;

  const updateFormData = (data: Partial<PropertyFormData>) => {
    setFormData((prev) => ({ ...prev, ...data }));
  };

  const nextStep = () => {
    if (currentStep < totalSteps) {
      setCurrentStep(currentStep + 1);
    }
  };

  const prevStep = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  const goToStep = (step: number) => {
    if (step >= 1 && step <= totalSteps) {
      setCurrentStep(step);
    }
  };

  const addRoomType = (room: Omit<RoomType, 'id'>) => {
    const newRoom: RoomType = {
      ...room,
      id: crypto.randomUUID(),
    };
    setFormData((prev) => ({
      ...prev,
      roomTypes: [...prev.roomTypes, newRoom],
    }));
  };

  const updateRoomType = (id: string, updates: Partial<RoomType>) => {
    setFormData((prev) => ({
      ...prev,
      roomTypes: prev.roomTypes.map((room) =>
        room.id === id ? { ...room, ...updates } : room
      ),
    }));
  };

  const removeRoomType = (id: string) => {
    setFormData((prev) => ({
      ...prev,
      roomTypes: prev.roomTypes.filter((room) => room.id !== id),
    }));
  };

  const addGalleryImage = (file: File) => {
    const preview = URL.createObjectURL(file);
    setFormData((prev) => ({
      ...prev,
      galleryImages: [...prev.galleryImages, { file, preview }],
    }));
  };

  const removeGalleryImage = (index: number) => {
    setFormData((prev) => {
      const newImages = [...prev.galleryImages];
      URL.revokeObjectURL(newImages[index].preview);
      newImages.splice(index, 1);
      return { ...prev, galleryImages: newImages };
    });
  };

  const setCoverImage = (file: File) => {
    if (formData.coverImagePreview) {
      URL.revokeObjectURL(formData.coverImagePreview);
    }
    setFormData((prev) => ({
      ...prev,
      coverImage: file,
      coverImagePreview: URL.createObjectURL(file),
    }));
  };

  const toggleAmenity = (amenityId: string) => {
    setFormData((prev) => ({
      ...prev,
      amenities: prev.amenities.includes(amenityId)
        ? prev.amenities.filter((id) => id !== amenityId)
        : [...prev.amenities, amenityId],
    }));
  };

  const resetForm = () => {
    // Clean up image previews
    if (formData.coverImagePreview) {
      URL.revokeObjectURL(formData.coverImagePreview);
    }
    formData.galleryImages.forEach((img) => URL.revokeObjectURL(img.preview));
    formData.roomTypes.forEach((room) => {
      if (room.imagePreview) URL.revokeObjectURL(room.imagePreview);
    });

    setFormData(initialFormData);
    setCurrentStep(1);
  };

  return {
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
  };
};
