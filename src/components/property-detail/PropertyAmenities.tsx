import { 
  Wifi, Car, Utensils, Dumbbell, Waves, Sparkles, 
  Wind, Coffee, Tv, Shield, Users, Mountain, Sun, 
  Bath, UtensilsCrossed, Wine, Plane, TreePine
} from 'lucide-react';

interface PropertyAmenitiesProps {
  amenities: string[];
}

const amenityIcons: Record<string, any> = {
  'Free WiFi': Wifi,
  'WiFi': Wifi,
  'High-Speed WiFi': Wifi,
  'Parking': Car,
  'Valet Parking': Car,
  'Restaurant': Utensils,
  'Restaurants': Utensils,
  'Fine Dining': UtensilsCrossed,
  'Gym': Dumbbell,
  'Pool': Waves,
  'Private Pool': Waves,
  'Infinity Pool': Waves,
  'Multiple Pools': Waves,
  'Spa': Sparkles,
  'Ayurvedic Spa': Sparkles,
  'Air Conditioning': Wind,
  'AC': Wind,
  'Breakfast Included': Coffee,
  'Breakfast': Coffee,
  'Butler Service': Users,
  'Butler': Users,
  'Concierge': Users,
  'Mountain Views': Mountain,
  'Beach Access': Sun,
  'Beachfront': Sun,
  'Private Beach': Sun,
  'Rooftop Bar': Wine,
  'Bar': Wine,
  'Airport Transfer': Plane,
  'Kitchen': UtensilsCrossed,
  'Full Kitchen': UtensilsCrossed,
  'Garden': TreePine,
  'Private Garden': TreePine,
  'Security': Shield,
  'Fireplace': Sparkles,
  'Laundry': Bath,
};

export const PropertyAmenities = ({ amenities }: PropertyAmenitiesProps) => {
  return (
    <div className="space-y-4">
      <h3 className="heading-card text-foreground">Amenities & Facilities</h3>
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        {amenities.map((amenity) => {
          const Icon = amenityIcons[amenity] || Sparkles;
          return (
            <div 
              key={amenity}
              className="flex items-center gap-3 p-4 rounded-xl bg-secondary/50 border border-border/50"
            >
              <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                <Icon className="w-5 h-5 text-primary" />
              </div>
              <span className="text-sm font-medium text-foreground">{amenity}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
};
