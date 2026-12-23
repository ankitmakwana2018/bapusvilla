import { useState } from 'react';
import { format } from 'date-fns';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Card, CardContent } from '@/components/ui/card';
import { CalendarIcon, Plus, Trash2, IndianRupee } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface DatePricing {
  id: string;
  startDate: Date;
  endDate: Date;
  price: number;
  label: string;
}

interface RoomDatePricingProps {
  datePricing: DatePricing[];
  onAdd: (pricing: Omit<DatePricing, 'id'>) => void;
  onRemove: (id: string) => void;
}

const RoomDatePricing = ({ datePricing, onAdd, onRemove }: RoomDatePricingProps) => {
  const [startDate, setStartDate] = useState<Date>();
  const [endDate, setEndDate] = useState<Date>();
  const [price, setPrice] = useState('');
  const [label, setLabel] = useState('');

  const handleAdd = () => {
    if (startDate && endDate && price) {
      onAdd({
        startDate,
        endDate,
        price: parseFloat(price),
        label: label || `${format(startDate, 'MMM d')} - ${format(endDate, 'MMM d')}`,
      });
      setStartDate(undefined);
      setEndDate(undefined);
      setPrice('');
      setLabel('');
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
        <Label className="text-base font-medium">Date-wise Pricing</Label>
        <span className="text-xs text-muted-foreground">Override base price for specific dates</span>
      </div>

      {/* Existing pricing entries */}
      {datePricing.length > 0 && (
        <div className="space-y-2">
          {datePricing.map((dp) => (
            <Card key={dp.id} className="bg-muted/50">
              <CardContent className="p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
                  <div>
                    <p className="text-sm font-medium">{dp.label}</p>
                    <p className="text-xs text-muted-foreground">
                      {format(dp.startDate, 'MMM d, yyyy')} - {format(dp.endDate, 'MMM d, yyyy')}
                    </p>
                  </div>
                  <div className="flex items-center gap-1 text-primary font-semibold">
                    <IndianRupee className="h-3.5 w-3.5" />
                    {dp.price}/night
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => onRemove(dp.id)}
                  className="h-8 w-8"
                >
                  <Trash2 className="h-4 w-4 text-destructive" />
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Add new pricing form */}
      <div className="border rounded-lg p-4 space-y-4 bg-background">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label className="text-xs">Start Date</Label>
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className={cn(
                    'w-full justify-start text-left font-normal h-9',
                    !startDate && 'text-muted-foreground'
                  )}
                >
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {startDate ? format(startDate, 'MMM d, yyyy') : 'Select'}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  mode="single"
                  selected={startDate}
                  onSelect={setStartDate}
                  disabled={(date) => date < new Date()}
                  initialFocus
                  className="pointer-events-auto"
                />
              </PopoverContent>
            </Popover>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs">End Date</Label>
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className={cn(
                    'w-full justify-start text-left font-normal h-9',
                    !endDate && 'text-muted-foreground'
                  )}
                >
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {endDate ? format(endDate, 'MMM d, yyyy') : 'Select'}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  mode="single"
                  selected={endDate}
                  onSelect={setEndDate}
                  disabled={(date) => date < (startDate || new Date())}
                  initialFocus
                  className="pointer-events-auto"
                />
              </PopoverContent>
            </Popover>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label className="text-xs">Price (₹)</Label>
            <div className="relative">
              <IndianRupee className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
              <Input
                type="number"
                placeholder="3500"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="pl-8 h-9"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs">Label (optional)</Label>
            <Input
              placeholder="e.g., Weekend Rate"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              className="h-9"
            />
          </div>
        </div>

        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={handleAdd}
          disabled={!startDate || !endDate || !price}
          className="w-full"
        >
          <Plus className="h-4 w-4 mr-1" />
          Add Date Pricing
        </Button>
      </div>
    </div>
  );
};

export default RoomDatePricing;
