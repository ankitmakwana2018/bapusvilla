import { useState } from 'react';
import { PropertyFormData, RoomType, DatePricing } from '@/hooks/usePropertyForm';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Plus, Pencil, Trash2, Bed, Users, Ruler, IndianRupee, ImagePlus, CalendarDays } from 'lucide-react';
import RoomDatePricing from './RoomDatePricing';
import { Checkbox } from '@/components/ui/checkbox';
import { mealNames, mealLabel, readMealOptions } from '@/lib/mealPricing';

const bedTypes = [
  'Single Bed',
  'Double Bed',
  'Queen Bed',
  'King Bed',
  'Twin Beds',
  'Bunk Beds',
  'Sofa Bed',
];

interface PropertyRoomTypesProps {
  formData: PropertyFormData;
  addRoomType: (room: Omit<RoomType, 'id'>) => void;
  updateRoomType: (id: string, updates: Partial<RoomType>) => void;
  removeRoomType: (id: string) => void;
}

const PropertyRoomTypes = ({
  formData,
  addRoomType,
  updateRoomType,
  removeRoomType,
}: PropertyRoomTypesProps) => {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingRoom, setEditingRoom] = useState<RoomType | null>(null);
  const [roomForm, setRoomForm] = useState({
    name: '',
    description: '',
    basePrice: '',
    extraBedPrice: '0',
    mealOptions: readMealOptions(null),
    maxOccupancy: '2',
    bedType: 'Double Bed',
    roomSize: '',
    totalRooms: '1',
    imageFile: undefined as File | undefined,
    imagePreview: '',
    datePricing: [] as DatePricing[],
  });

  const resetForm = () => {
    setRoomForm({
      name: '',
      description: '',
      basePrice: '',
      extraBedPrice: '0',
    mealOptions: readMealOptions(null),
      maxOccupancy: '2',
      bedType: 'Double Bed',
      roomSize: '',
      totalRooms: '1',
      imageFile: undefined,
      imagePreview: '',
      datePricing: [],
    });
    setEditingRoom(null);
  };

  const handleOpenDialog = (room?: RoomType) => {
    if (room) {
      setEditingRoom(room);
      setRoomForm({
        name: room.name,
        description: room.description,
        basePrice: room.basePrice.toString(),
        extraBedPrice: String(room.extraBedPrice ?? 0),
        mealOptions: readMealOptions(room.mealOptions),
        maxOccupancy: room.maxOccupancy.toString(),
        bedType: room.bedType,
        roomSize: room.roomSize,
        totalRooms: room.totalRooms.toString(),
        imageFile: room.imageFile,
        imagePreview: room.imagePreview || '',
        datePricing: room.datePricing || [],
      });
    } else {
      resetForm();
    }
    setIsDialogOpen(true);
  };

  const handleCloseDialog = () => {
    setIsDialogOpen(false);
    resetForm();
  };

  const handleSaveRoom = () => {
    const roomData = {
      name: roomForm.name,
      description: roomForm.description,
      basePrice: parseFloat(roomForm.basePrice) || 0,
      extraBedPrice: Number(roomForm.extraBedPrice),
      mealOptions: roomForm.mealOptions,
      maxOccupancy: parseInt(roomForm.maxOccupancy) || 2,
      bedType: roomForm.bedType,
      roomSize: roomForm.roomSize,
      totalRooms: parseInt(roomForm.totalRooms) || 1,
      imageFile: roomForm.imageFile,
      imagePreview: roomForm.imagePreview,
      datePricing: roomForm.datePricing,
    };

    if (editingRoom) {
      updateRoomType(editingRoom.id, roomData);
    } else {
      addRoomType(roomData);
    }

    handleCloseDialog();
  };

  const handleAddDatePricing = (pricing: Omit<DatePricing, 'id'>) => {
    const newPricing: DatePricing = {
      ...pricing,
      id: crypto.randomUUID(),
    };
    setRoomForm((prev) => ({
      ...prev,
      datePricing: [...prev.datePricing, newPricing],
    }));
  };

  const handleRemoveDatePricing = (id: string) => {
    setRoomForm((prev) => ({
      ...prev,
      datePricing: prev.datePricing.filter((dp) => dp.id !== id),
    }));
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setRoomForm((prev) => ({
        ...prev,
        imageFile: file,
        imagePreview: URL.createObjectURL(file),
      }));
    }
  };

  return (
    <div className="space-y-8">
      <div className="text-center mb-8">
        <h2 className="text-2xl font-display font-bold text-foreground">Room Types & Pricing</h2>
        <p className="text-muted-foreground mt-2">
          Add the different room types available at your property
        </p>
      </div>

      {/* Room List */}
      {formData.roomTypes.length > 0 && (
        <div className="grid gap-4">
          {formData.roomTypes.map((room) => (
            <Card key={room.id} className="overflow-hidden">
              <div className="flex flex-col md:flex-row">
                {room.imagePreview && (
                  <div className="md:w-48 h-32 md:h-auto flex-shrink-0">
                    <img
                      src={room.imagePreview}
                      alt={room.name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}
                <CardContent className="flex-1 p-4">
                  <div className="flex justify-between items-start mb-3">
                    <div>
                      <h3 className="font-semibold text-lg">{room.name}</h3>
                      <p className="text-sm text-muted-foreground line-clamp-2">
                        {room.description}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleOpenDialog(room)}
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => removeRoomType(room.id)}
                      >
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-4 text-sm">
                    <div className="flex items-center gap-1.5">
                      <IndianRupee className="h-4 w-4 text-primary" />
                      <span className="font-semibold">₹{room.basePrice}</span>
                      <span className="text-muted-foreground">/night</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Users className="h-4 w-4 text-muted-foreground" />
                      <span>{room.maxOccupancy} guests + 1 extra (₹{room.extraBedPrice ?? 0}/night)</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Bed className="h-4 w-4 text-muted-foreground" />
                      <span>{room.bedType}</span>
                    </div>
                    {room.roomSize && (
                      <div className="flex items-center gap-1.5">
                        <Ruler className="h-4 w-4 text-muted-foreground" />
                        <span>{room.roomSize}</span>
                      </div>
                    )}
                    <div className="text-muted-foreground">
                      {room.totalRooms} room{room.totalRooms > 1 ? 's' : ''} available
                    </div>
                    {mealNames.filter(meal => room.mealOptions?.[meal]?.available).map(meal => <span key={meal} className="text-muted-foreground">{mealLabel(meal)}: {room.mealOptions[meal].price > 0 ? `₹${room.mealOptions[meal].price}/guest/day` : 'complimentary'}</span>)}
                    {room.datePricing && room.datePricing.length > 0 && (
                      <div className="flex items-center gap-1.5 text-primary">
                        <CalendarDays className="h-4 w-4" />
                        <span>{room.datePricing.length} seasonal rate{room.datePricing.length > 1 ? 's' : ''}</span>
                      </div>
                    )}
                  </div>
                </CardContent>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Add Room Button */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogTrigger asChild>
          <Button
            variant="outline"
            className="w-full h-24 border-dashed border-2"
            onClick={() => handleOpenDialog()}
          >
            <Plus className="h-5 w-5 mr-2" />
            Add Room Type
          </Button>
        </DialogTrigger>
        <DialogContent className="w-[calc(100vw-1rem)] max-w-lg max-h-[90dvh] overflow-y-auto p-4 sm:p-6">
          <DialogHeader>
            <DialogTitle>
              {editingRoom ? 'Edit Room Type' : 'Add New Room Type'}
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-4">
            {/* Room Image */}
            <div className="space-y-2">
              <Label>Room Photo</Label>
              {roomForm.imagePreview ? (
                <div className="relative aspect-video rounded-lg overflow-hidden">
                  <img
                    src={roomForm.imagePreview}
                    alt="Room preview"
                    className="w-full h-full object-cover"
                  />
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    className="absolute bottom-2 right-2"
                    onClick={() => document.getElementById('room-image')?.click()}
                  >
                    Change
                  </Button>
                </div>
              ) : (
                <label 
                  htmlFor="room-image"
                  className="flex flex-col items-center justify-center h-32 border-2 border-dashed rounded-lg cursor-pointer hover:border-primary/50 transition-colors"
                >
                  <ImagePlus className="h-8 w-8 text-muted-foreground mb-2" />
                  <span className="text-sm text-muted-foreground">Upload room photo</span>
                </label>
              )}
              <input
                id="room-image"
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleImageChange}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="roomName">Room Name *</Label>
              <Input
                id="roomName"
                placeholder="e.g., Deluxe Ocean View"
                value={roomForm.name}
                onChange={(e) => setRoomForm((prev) => ({ ...prev, name: e.target.value }))}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="roomDescription">Description</Label>
              <Textarea
                id="roomDescription"
                placeholder="Describe the room features..."
                value={roomForm.description}
                onChange={(e) =>
                  setRoomForm((prev) => ({ ...prev, description: e.target.value }))
                }
                rows={3}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="basePrice">Price per Night (₹) *</Label>
                <div className="relative">
                  <IndianRupee className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="basePrice"
                    type="number"
                    placeholder="2500"
                    value={roomForm.basePrice}
                    onChange={(e) =>
                      setRoomForm((prev) => ({ ...prev, basePrice: e.target.value }))
                    }
                    className="pl-10"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="maxOccupancy">Included Guests *</Label>
                <Input
                  id="maxOccupancy"
                  type="number"
                  min="1"
                  max="20"
                  value={roomForm.maxOccupancy}
                  onChange={(e) =>
                    setRoomForm((prev) => ({ ...prev, maxOccupancy: e.target.value }))
                  }
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="extraBedPrice">Extra Bed Price per Night (₹) *</Label>
              <Input id="extraBedPrice" type="number" min="0" step="0.01" value={roomForm.extraBedPrice}
                onChange={(e) => setRoomForm((prev) => ({ ...prev, extraBedPrice: e.target.value }))} />
              <p className="text-xs text-muted-foreground">One extra guest allowed above included capacity. ₹0 means no extra charge.</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="bedType">Bed Type *</Label>
                <Select
                  value={roomForm.bedType}
                  onValueChange={(value) =>
                    setRoomForm((prev) => ({ ...prev, bedType: value }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {bedTypes.map((type) => (
                      <SelectItem key={type} value={type}>
                        {type}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="roomSize">Room Size</Label>
                <Input
                  id="roomSize"
                  placeholder="e.g., 35 sq m"
                  value={roomForm.roomSize}
                  onChange={(e) =>
                    setRoomForm((prev) => ({ ...prev, roomSize: e.target.value }))
                  }
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="totalRooms">Number of Rooms Available *</Label>
              <Input
                id="totalRooms"
                type="number"
                min="1"
                value={roomForm.totalRooms}
                onChange={(e) =>
                  setRoomForm((prev) => ({ ...prev, totalRooms: e.target.value }))
                }
              />
              <p className="text-xs text-muted-foreground">
                How many rooms of this type do you have?
              </p>
            </div>

            <fieldset className="space-y-4 border-t border-border pt-4">
              <legend className="font-medium">Meals</legend>
              {mealNames.map(meal => <div key={meal} className="space-y-2">
                <label className="flex items-center gap-2 text-sm font-medium">
                  <Checkbox aria-label={`${mealLabel(meal)} available`} checked={roomForm.mealOptions[meal].available}
                    onCheckedChange={checked => setRoomForm(prev => ({ ...prev, mealOptions: { ...prev.mealOptions, [meal]: { ...prev.mealOptions[meal], available: checked === true } } }))} />
                  {mealLabel(meal)} available
                </label>
                {roomForm.mealOptions[meal].available && <>
                  <Label htmlFor={`${meal}-price`}>{mealLabel(meal)} price per guest per day (₹)</Label>
                  <Input id={`${meal}-price`} type="number" min="0" step="0.01" placeholder="0" value={roomForm.mealOptions[meal].price || ''}
                    onChange={e => setRoomForm(prev => ({ ...prev, mealOptions: { ...prev.mealOptions, [meal]: { ...prev.mealOptions[meal], price: Math.max(0, Number(e.target.value) || 0) } } }))} />
                  {roomForm.mealOptions[meal].price === 0 && <p className="text-xs text-muted-foreground">{meal === 'breakfast' ? 'Complimentary breakfast included in the booking.' : 'Included at no extra charge when selected.'}</p>}
                </>}
              </div>)}
            </fieldset>

            {/* Date-wise Pricing Section */}
            <div className="border-t pt-4 mt-4">
              <RoomDatePricing
                datePricing={roomForm.datePricing}
                onAdd={handleAddDatePricing}
                onRemove={handleRemoveDatePricing}
              />
            </div>
          </div>

          <div className="flex gap-3 justify-end">
            <Button variant="outline" onClick={handleCloseDialog}>
              Cancel
            </Button>
            <Button
              onClick={handleSaveRoom}
              disabled={!roomForm.name || !roomForm.basePrice || roomForm.extraBedPrice === '' || !Number.isFinite(Number(roomForm.extraBedPrice)) || Number(roomForm.extraBedPrice) < 0 || Number(roomForm.maxOccupancy) < 1}
            >
              {editingRoom ? 'Save Changes' : 'Add Room'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {formData.roomTypes.length === 0 && (
        <p className="text-center text-muted-foreground py-8">
          Add at least one room type to continue
        </p>
      )}
    </div>
  );
};

export default PropertyRoomTypes;
