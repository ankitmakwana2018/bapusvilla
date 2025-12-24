import { Star, MapPin, Shield, Clock, Users } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import type { Property } from '@/data/properties';

interface PropertyInfoProps {
  property: Property;
}

export const PropertyInfo = ({ property }: PropertyInfoProps) => {
  return (
    <div className="space-y-6">
      {/* Type Badge */}
      <div className="flex items-center gap-3">
        <Badge variant="secondary" className="capitalize text-sm px-3 py-1">
          {property.type}
        </Badge>
        {property.verified && (
          <Badge variant="outline" className="text-sm px-3 py-1 border-accent text-accent">
            <Shield className="w-3.5 h-3.5 mr-1.5" />
            Verified
          </Badge>
        )}
      </div>

      {/* Title & Location */}
      <div>
        <h1 className="heading-section text-foreground mb-2">{property.name}</h1>
        <div className="flex items-center gap-2 text-muted-foreground">
          <MapPin className="w-4 h-4" />
          <span>{property.location}, {property.city}, {property.state}</span>
        </div>
      </div>

      {/* Stats */}
      <div className="flex items-center gap-6">
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 text-gold">
            <Star className="w-5 h-5 fill-current" />
            <span className="font-semibold text-lg">{property.rating}</span>
          </div>
          <span className="text-muted-foreground">({property.reviewCount} reviews)</span>
        </div>
      </div>

      {/* Description */}
      <p className="text-body text-lg leading-relaxed">{property.description}</p>

      {/* Highlights */}
      <div className="flex flex-wrap gap-3">
        {property.highlights.map((highlight) => (
          <div 
            key={highlight} 
            className="flex items-center gap-2 px-4 py-2 rounded-full bg-secondary text-secondary-foreground text-sm"
          >
            <Star className="w-4 h-4 text-gold" />
            {highlight}
          </div>
        ))}
      </div>
    </div>
  );
};
