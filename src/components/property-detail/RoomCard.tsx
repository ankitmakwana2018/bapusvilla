import { Users, Bed, Bath, Maximize2, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { Room } from '@/data/properties';

interface RoomCardProps {
  room: Room;
  onSelect: (room: Room) => void;
}

export const RoomCard = ({ room, onSelect }: RoomCardProps) => {
  return (
    <div className="bg-card rounded-2xl overflow-hidden border border-border shadow-soft hover-lift">
      <div className="grid md:grid-cols-3 gap-0">
        {/* Image */}
        <div className="image-zoom aspect-[4/3] md:aspect-auto">
          <img 
            src={room.image} 
            alt={room.name}
            className="w-full h-full object-cover"
          />
        </div>

        {/* Details */}
        <div className="p-6 md:col-span-2 flex flex-col">
          <div className="flex-1">
            <h4 className="heading-card text-foreground mb-2">{room.name}</h4>
            <p className="text-body mb-4">{room.description}</p>

            {/* Room Features */}
            <div className="flex flex-wrap gap-4 mb-4">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Users className="w-4 h-4" />
                <span>{room.maxGuests} guests + 1 extra</span>
              </div>
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Bed className="w-4 h-4" />
                <span>{room.beds} {room.beds === 1 ? 'bed' : 'beds'}</span>
              </div>
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Bath className="w-4 h-4" />
                <span>{room.baths} {room.baths === 1 ? 'bath' : 'baths'}</span>
              </div>
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Maximize2 className="w-4 h-4" />
                <span>{room.size} sq ft</span>
              </div>
            </div>

            {room.extraBedPrice !== undefined && <p className="text-sm text-muted-foreground mb-3">Extra bed: ₹{room.extraBedPrice.toLocaleString()}/night</p>}
            {/* Room Amenities */}
            <div className="flex flex-wrap gap-2">
              {room.amenities.map((amenity) => (
                <div 
                  key={amenity}
                  className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-secondary text-secondary-foreground text-xs"
                >
                  <Check className="w-3 h-3 text-accent" />
                  {amenity}
                </div>
              ))}
            </div>
          </div>

          {/* Price & Action */}
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mt-6 pt-4 border-t border-border">
            <div>
              <span className="text-2xl font-serif font-semibold text-primary">
                ₹{room.price.toLocaleString()}
              </span>
              <span className="text-muted-foreground">/night</span>
            </div>
            <Button onClick={() => onSelect(room)} className="w-full sm:w-auto px-8">
              Select Room
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};
