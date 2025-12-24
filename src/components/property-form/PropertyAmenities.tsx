import { useEffect, useState } from 'react';
import { PropertyFormData } from '@/hooks/usePropertyForm';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { supabase } from '@/integrations/supabase/client';
import { 
  Wifi, Thermometer, Waves, Sparkles, Utensils, Wine, 
  Dumbbell, Car, Bell, Umbrella, PawPrint, ChefHat, 
  Shirt, Tv, Bath, Loader2 
} from 'lucide-react';

interface Amenity {
  id: string;
  name: string;
  icon: string;
  category: string;
}

const iconMap: Record<string, React.ElementType> = {
  wifi: Wifi,
  thermometer: Thermometer,
  waves: Waves,
  sparkles: Sparkles,
  utensils: Utensils,
  wine: Wine,
  dumbbell: Dumbbell,
  car: Car,
  'concierge-bell': Bell,
  umbrella: Umbrella,
  'paw-print': PawPrint,
  'chef-hat': ChefHat,
  shirt: Shirt,
  tv: Tv,
  bath: Bath,
};

interface PropertyAmenitiesProps {
  formData: PropertyFormData;
  toggleAmenity: (amenityId: string) => void;
}

const PropertyAmenities = ({ formData, toggleAmenity }: PropertyAmenitiesProps) => {
  const [amenities, setAmenities] = useState<Amenity[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAmenities = async () => {
      const { data, error } = await supabase
        .from('amenities')
        .select('*')
        .order('category', { ascending: true });

      if (!error && data) {
        setAmenities(data);
      }
      setLoading(false);
    };

    fetchAmenities();
  }, []);

  // Group amenities by category
  const groupedAmenities = amenities.reduce((acc, amenity) => {
    const category = amenity.category || 'general';
    if (!acc[category]) {
      acc[category] = [];
    }
    acc[category].push(amenity);
    return acc;
  }, {} as Record<string, Amenity[]>);

  const categoryLabels: Record<string, string> = {
    connectivity: 'Connectivity',
    comfort: 'Comfort',
    recreation: 'Recreation',
    wellness: 'Wellness & Spa',
    dining: 'Dining',
    fitness: 'Fitness',
    services: 'Services',
    policies: 'Policies',
    amenities: 'Room Amenities',
    entertainment: 'Entertainment',
    general: 'General',
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="text-center mb-8">
        <h2 className="text-2xl font-display font-bold text-foreground">Amenities & Features</h2>
        <p className="text-muted-foreground mt-2">
          Select the amenities your property offers
        </p>
      </div>

      <div className="space-y-8">
        {Object.entries(groupedAmenities).map(([category, categoryAmenities]) => (
          <div key={category} className="space-y-4">
            <Label className="text-lg font-semibold capitalize">
              {categoryLabels[category] || category}
            </Label>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {categoryAmenities.map((amenity) => {
                const IconComponent = iconMap[amenity.icon || ''] || Sparkles;
                const isSelected = formData.amenities.includes(amenity.id);

                return (
                  <label
                    key={amenity.id}
                    className={`flex items-center gap-3 p-4 rounded-xl border-2 cursor-pointer transition-all ${
                      isSelected
                        ? 'border-primary bg-primary/10'
                        : 'border-border hover:border-primary/50'
                    }`}
                  >
                    <Checkbox
                      checked={isSelected}
                      onCheckedChange={() => toggleAmenity(amenity.id)}
                      className="sr-only"
                    />
                    <IconComponent
                      className={`h-5 w-5 ${
                        isSelected ? 'text-primary' : 'text-muted-foreground'
                      }`}
                    />
                    <span
                      className={`text-sm font-medium ${
                        isSelected ? 'text-foreground' : 'text-muted-foreground'
                      }`}
                    >
                      {amenity.name}
                    </span>
                  </label>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      <p className="text-sm text-muted-foreground text-center">
        Selected {formData.amenities.length} amenities
      </p>
    </div>
  );
};

export default PropertyAmenities;
