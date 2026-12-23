import { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { 
  ChevronLeft, 
  ChevronRight,
  Hotel,
  Calendar
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { format, addMonths, subMonths, startOfMonth, endOfMonth, eachDayOfInterval, isWithinInterval, parseISO } from 'date-fns';

interface Property {
  id: string;
  name: string;
}

interface RoomType {
  id: string;
  name: string;
  total_rooms: number;
  property_id: string;
}

interface Booking {
  id: string;
  room_type_id: string;
  room_count: number;
  check_in: string;
  check_out: string;
  status: string;
}

export default function AdminCalendar() {
  const { user, isAdmin } = useAuth();
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedProperty, setSelectedProperty] = useState<string>('');
  const [properties, setProperties] = useState<Property[]>([]);
  const [roomTypes, setRoomTypes] = useState<RoomType[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchProperties();
  }, [user, isAdmin]);

  useEffect(() => {
    if (selectedProperty) {
      fetchRoomTypes();
      fetchBookings();
    }
  }, [selectedProperty, currentMonth]);

  const fetchProperties = async () => {
    if (!user) return;

    try {
      let query = supabase.from('properties').select('id, name');
      if (!isAdmin) {
        query = query.eq('owner_id', user.id);
      }
      const { data } = await query;
      setProperties(data || []);
      if (data && data.length > 0) {
        setSelectedProperty(data[0].id);
      }
    } catch (error) {
      console.error('Error fetching properties:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchRoomTypes = async () => {
    const { data } = await supabase
      .from('room_types')
      .select('*')
      .eq('property_id', selectedProperty);
    setRoomTypes(data || []);
  };

  const fetchBookings = async () => {
    const monthStart = startOfMonth(currentMonth);
    const monthEnd = endOfMonth(currentMonth);

    const source = isAdmin
      ? supabase.from('bookings').select('id, room_type_id, room_count, check_in, check_out, status')
      : supabase.rpc('owner_bookings').select('id, room_type_id, room_count, check_in, check_out, status');
    const { data } = await source
      .eq('property_id', selectedProperty)
      .gte('check_out', format(monthStart, 'yyyy-MM-dd'))
      .lte('check_in', format(monthEnd, 'yyyy-MM-dd'))
      .in('status', ['confirmed', 'pending']);

    setBookings(data || []);
  };

  const getBookingsForRoomOnDate = (roomTypeId: string, date: Date) => {
    return bookings.filter(booking => {
      if (booking.room_type_id !== roomTypeId) return false;
      const checkIn = parseISO(booking.check_in);
      const checkOut = parseISO(booking.check_out);
      return date >= checkIn && date < checkOut;
    });
  };

  const getAvailabilityColor = (bookingsCount: number, totalRooms: number) => {
    const ratio = bookingsCount / totalRooms;
    if (ratio === 0) return 'bg-green-100 text-green-700';
    if (ratio < 0.5) return 'bg-yellow-100 text-yellow-700';
    if (ratio < 1) return 'bg-orange-100 text-orange-700';
    return 'bg-red-100 text-red-700';
  };

  const daysInMonth = eachDayOfInterval({
    start: startOfMonth(currentMonth),
    end: endOfMonth(currentMonth)
  });

  const getRoomStats = (roomTypeId: string) => {
    const roomBookings = bookings.filter(b => b.room_type_id === roomTypeId);
    const confirmedCount = roomBookings.filter(b => b.status === 'confirmed').length;
    const pendingCount = roomBookings.filter(b => b.status === 'pending').length;
    
    // Calculate average occupancy for the month
    const totalDays = daysInMonth.length;
    const roomType = roomTypes.find(r => r.id === roomTypeId);
    const totalCapacity = (roomType?.total_rooms || 1) * totalDays;
    
    let bookedDays = 0;
    daysInMonth.forEach(day => {
      bookedDays += getBookingsForRoomOnDate(roomTypeId, day).reduce((sum, b) => sum + b.room_count, 0);
    });
    
    const occupancy = Math.round((bookedDays / totalCapacity) * 100);
    
    return { confirmedCount, pendingCount, occupancy };
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="heading-section text-foreground">Availability Calendar</h1>
          <p className="text-muted-foreground mt-1">
            Manage room availability and view bookings
          </p>
        </div>
      </div>

      {/* Property Selector and Month Navigation */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <Select value={selectedProperty} onValueChange={setSelectedProperty}>
              <SelectTrigger className="w-full sm:w-[300px]">
                <Hotel className="w-4 h-4 mr-2" />
                <SelectValue placeholder="Select a property" />
              </SelectTrigger>
              <SelectContent>
                {properties.map(property => (
                  <SelectItem key={property.id} value={property.id}>
                    {property.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <div className="flex w-full sm:w-auto items-center justify-between gap-2 sm:gap-4">
              <Button
                variant="outline"
                size="icon"
                onClick={() => setCurrentMonth(subMonths(currentMonth, 1))}
              >
                <ChevronLeft className="w-4 h-4" />
              </Button>
              <span className="min-w-0 sm:min-w-[180px] flex-1 sm:flex-none text-center font-serif text-base sm:text-xl font-medium">
                {format(currentMonth, 'MMMM yyyy')}
              </span>
              <Button
                variant="outline"
                size="icon"
                onClick={() => setCurrentMonth(addMonths(currentMonth, 1))}
              >
                <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Legend */}
      <div className="flex flex-wrap gap-4">
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded bg-green-100 border border-green-200" />
          <span className="text-sm text-muted-foreground">Available</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded bg-yellow-100 border border-yellow-200" />
          <span className="text-sm text-muted-foreground">Low Availability</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded bg-orange-100 border border-orange-200" />
          <span className="text-sm text-muted-foreground">Almost Full</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded bg-red-100 border border-red-200" />
          <span className="text-sm text-muted-foreground">Fully Booked</span>
        </div>
      </div>

      {/* Calendar Grid */}
      {!selectedProperty ? (
        <Card>
          <CardContent className="py-12 text-center">
            <Calendar className="w-12 h-12 mx-auto mb-4 text-muted-foreground opacity-50" />
            <p className="text-muted-foreground">Select a property to view availability</p>
          </CardContent>
        </Card>
      ) : roomTypes.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            {loading ? 'Loading...' : 'No room types found for this property. Add room types first.'}
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="p-0 overflow-x-auto">
            <table className="w-full min-w-[800px]">
              <thead>
                <tr className="border-b">
                  <th className="text-left p-4 font-medium text-foreground sticky left-0 bg-card z-10">
                    Room Type
                  </th>
                  {daysInMonth.map(day => (
                    <th 
                      key={day.toISOString()} 
                      className="text-center p-2 text-sm font-medium text-muted-foreground min-w-[40px]"
                    >
                      <div>{format(day, 'd')}</div>
                      <div className="text-xs">{format(day, 'EEE')}</div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {roomTypes.map(roomType => (
                  <tr key={roomType.id} className="border-b last:border-0">
                    <td className="p-4 font-medium text-foreground sticky left-0 bg-card z-10">
                      <div>{roomType.name}</div>
                      <div className="text-xs text-muted-foreground">
                        {roomType.total_rooms} rooms
                      </div>
                    </td>
                    {daysInMonth.map(day => {
                      const dayBookings = getBookingsForRoomOnDate(roomType.id, day);
                      const booked = dayBookings.reduce((sum, b) => sum + b.room_count, 0);
                      const available = roomType.total_rooms - booked;
                      
                      return (
                        <td 
                          key={day.toISOString()} 
                          className="text-center p-1"
                        >
                          <div 
                            className={`
                              rounded p-2 text-xs font-medium cursor-pointer
                              ${getAvailabilityColor(booked, roomType.total_rooms)}
                              hover:opacity-80 transition-opacity
                            `}
                            title={`${available} of ${roomType.total_rooms} available`}
                          >
                            {available}
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}

      {/* Room Type Summary */}
      {roomTypes.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {roomTypes.map(roomType => {
            const stats = getRoomStats(roomType.id);
            return (
              <Card key={roomType.id}>
                <CardHeader>
                  <CardTitle className="font-serif text-lg">{roomType.name}</CardTitle>
                  <CardDescription>{roomType.total_rooms} total rooms</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Confirmed bookings</span>
                      <span className="font-medium">{stats.confirmedCount}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Pending bookings</span>
                      <span className="font-medium">{stats.pendingCount}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Avg. occupancy</span>
                      <span className="font-medium">{stats.occupancy}%</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
