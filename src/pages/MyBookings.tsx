import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { 
  Calendar, 
  MapPin, 
  Users, 
  CreditCard, 
  CheckCircle2, 
  Clock, 
  XCircle,
  Building,
  Bed,
  Banknote,
  ExternalLink,
  Phone,
  Mail,
  ChevronDown,
  ChevronUp
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

interface Booking {
  id: string;
  property_id: string;
  room_type_id: string;
  check_in: string;
  check_out: string;
  guests_count: number;
  total_amount: number;
  status: string;
  payment_status: string;
  guest_name: string;
  guest_email: string;
  guest_phone: string | null;
  special_requests: string | null;
  created_at: string;
  property_name: string;
  property_city: string;
  property_address: string;
  property_country: string;
  property_state: string | null;
  property_zip_code: string | null;
  property_latitude: number | null;
  property_longitude: number | null;
  property_google_map_link: string | null;
  property_contact_email: string | null;
  property_contact_phone: string | null;
  owner_email: string | null;
  owner_phone: string | null;
  room_name: string;
}

const statusConfig: Record<string, { label: string; variant: 'default' | 'secondary' | 'destructive' | 'outline'; icon: React.ElementType }> = {
  pending: { label: 'Pending', variant: 'secondary', icon: Clock },
  confirmed: { label: 'Confirmed', variant: 'default', icon: CheckCircle2 },
  cancelled: { label: 'Cancelled', variant: 'destructive', icon: XCircle },
  completed: { label: 'Completed', variant: 'outline', icon: CheckCircle2 },
};

const MyBookings = () => {
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [paymentDialogOpen, setPaymentDialogOpen] = useState(false);
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
  const [processingPayment, setProcessingPayment] = useState(false);
  const [cancelDialogOpen, setCancelDialogOpen] = useState(false);
  const [bookingToCancel, setBookingToCancel] = useState<Booking | null>(null);
  const [cancellingBooking, setCancellingBooking] = useState(false);
  const [expandedBookings, setExpandedBookings] = useState<Set<string>>(new Set());
  const [cardDetails, setCardDetails] = useState({
    cardNumber: '',
    expiry: '',
    cvv: '',
    name: '',
  });

  useEffect(() => {
    if (!authLoading && !user) {
      navigate('/auth');
      return;
    }

    if (user) {
      fetchBookings();
    }
  }, [user, authLoading, navigate]);

  const fetchBookings = async () => {
    if (!user) return;

    try {
      // First fetch bookings with property and room info
      const { data, error } = await supabase
        .from('bookings')
        .select(`
          id,
          property_id,
          room_type_id,
          check_in,
          check_out,
          guests_count,
          total_amount,
          status,
          payment_status,
          guest_name,
          guest_email,
          guest_phone,
          special_requests,
          created_at,
          properties!inner(name, city, address, country, state, zip_code, latitude, longitude, owner_id, google_map_link, contact_email, contact_phone),
          room_types!inner(name)
        `)
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;

      // Get unique owner IDs to fetch their profiles
      const ownerIds = [...new Set((data || []).map(b => (b.properties as any)?.owner_id).filter(Boolean))];
      
      let ownerProfiles: Record<string, { email: string; phone: string | null }> = {};
      
      if (ownerIds.length > 0) {
        const { data: profiles } = await supabase
          .from('profiles')
          .select('id, email, phone')
          .in('id', ownerIds);
        
        if (profiles) {
          profiles.forEach(p => {
            ownerProfiles[p.id] = { email: p.email, phone: p.phone };
          });
        }
      }

      const formattedBookings = (data || []).map(b => {
        const property = b.properties as any;
        const ownerId = property?.owner_id;
        const ownerProfile = ownerId ? ownerProfiles[ownerId] : null;
        
        return {
          id: b.id,
          property_id: b.property_id,
          room_type_id: b.room_type_id,
          check_in: b.check_in,
          check_out: b.check_out,
          guests_count: b.guests_count,
          total_amount: Number(b.total_amount),
          status: b.status,
          payment_status: b.payment_status,
          guest_name: b.guest_name,
          guest_email: b.guest_email,
          guest_phone: b.guest_phone,
          special_requests: b.special_requests,
          created_at: b.created_at,
          property_name: property?.name || 'Unknown',
          property_city: property?.city || '',
          property_address: property?.address || '',
          property_country: property?.country || '',
          property_state: property?.state || null,
          property_zip_code: property?.zip_code || null,
          property_latitude: property?.latitude ? Number(property.latitude) : null,
          property_longitude: property?.longitude ? Number(property.longitude) : null,
          property_google_map_link: property?.google_map_link || null,
          property_contact_email: property?.contact_email || null,
          property_contact_phone: property?.contact_phone || null,
          owner_email: ownerProfile?.email || null,
          owner_phone: ownerProfile?.phone || null,
          room_name: (b.room_types as any)?.name || 'Unknown'
        };
      });

      setBookings(formattedBookings);
    } catch (error) {
      console.error('Error fetching bookings:', error);
      toast.error('Failed to load bookings');
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-IN', {
      weekday: 'short',
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  const calculateNights = (checkIn: string, checkOut: string) => {
    const start = new Date(checkIn);
    const end = new Date(checkOut);
    return Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
  };

  const handlePayNow = (booking: Booking) => {
    setSelectedBooking(booking);
    setPaymentDialogOpen(true);
  };

  const handleCancelClick = (booking: Booking) => {
    setBookingToCancel(booking);
    setCancelDialogOpen(true);
  };

  const handleCancelBooking = async () => {
    if (!bookingToCancel) return;

    setCancellingBooking(true);

    try {
      const { error } = await supabase
        .from('bookings')
        .update({ status: 'cancelled' })
        .eq('id', bookingToCancel.id);

      if (error) throw error;

      setBookings(prev =>
        prev.map(b => b.id === bookingToCancel.id ? { ...b, status: 'cancelled' } : b)
      );

      toast.success('Booking cancelled successfully');
      setCancelDialogOpen(false);
      setBookingToCancel(null);
    } catch (error) {
      console.error('Error cancelling booking:', error);
      toast.error('Failed to cancel booking. Please try again.');
    } finally {
      setCancellingBooking(false);
    }
  };

  const handleProcessPayment = async () => {
    if (!selectedBooking) return;

    // Basic validation
    if (!cardDetails.cardNumber || !cardDetails.expiry || !cardDetails.cvv || !cardDetails.name) {
      toast.error('Please fill in all card details');
      return;
    }

    setProcessingPayment(true);

    // Simulate payment processing
    await new Promise(resolve => setTimeout(resolve, 2000));

    try {
      // Update booking status to completed after payment
      const { error } = await supabase
        .from('bookings')
        .update({ status: 'completed' })
        .eq('id', selectedBooking.id);

      if (error) throw error;

      setBookings(prev => 
        prev.map(b => b.id === selectedBooking.id ? { ...b, status: 'completed' } : b)
      );

      toast.success('Payment successful! Your booking is confirmed.');
      setPaymentDialogOpen(false);
      setSelectedBooking(null);
      setCardDetails({ cardNumber: '', expiry: '', cvv: '', name: '' });
    } catch (error) {
      console.error('Error processing payment:', error);
      toast.error('Payment failed. Please try again.');
    } finally {
      setProcessingPayment(false);
    }
  };

  const getStatusBadge = (status: string) => {
    const config = statusConfig[status] || statusConfig.pending;
    const Icon = config.icon;
    return (
      <Badge variant={config.variant} className="flex items-center gap-1">
        <Icon className="w-3 h-3" />
        {config.label}
      </Badge>
    );
  };

  if (authLoading || loading) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main className="pt-24 pb-16">
          <div className="container mx-auto px-4">
            <div className="max-w-4xl mx-auto space-y-6">
              {[1, 2, 3].map(i => (
                <Card key={i}>
                  <CardHeader>
                    <Skeleton className="h-6 w-48" />
                  </CardHeader>
                  <CardContent>
                    <Skeleton className="h-24 w-full" />
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Header />
      
      <main className="pt-24 pb-16">
        <div className="container mx-auto px-4">
          <div className="max-w-4xl mx-auto">
            {/* Page Header */}
            <div className="text-center py-12">
              <span className="text-label text-primary mb-4 block">Your Account</span>
              <h1 className="heading-section text-foreground mb-4">My Bookings</h1>
              <p className="text-muted-foreground max-w-xl mx-auto">
                View your booking history and manage your reservations
              </p>
            </div>

            {bookings.length === 0 ? (
              <Card className="text-center py-16">
                <CardContent>
                  <Calendar className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
                  <h3 className="text-xl font-semibold text-foreground mb-2">No bookings yet</h3>
                  <p className="text-muted-foreground mb-6">
                    Start exploring properties and book your next stay
                  </p>
                  <Button onClick={() => navigate('/properties')}>
                    Browse Properties
                  </Button>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-6">
                {bookings.map(booking => (
                  <Card key={booking.id} className="overflow-hidden">
                    <CardHeader className="bg-secondary/30 border-b">
                      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                        <div>
                          <CardTitle className="text-lg flex items-center gap-2">
                            <Building className="w-5 h-5 text-primary" />
                            {booking.property_name}
                          </CardTitle>
                          <p className="text-sm text-muted-foreground flex items-center gap-1 mt-1">
                            <MapPin className="w-4 h-4" />
                            {booking.property_city}
                          </p>
                        </div>
                        {getStatusBadge(booking.status)}
                      </div>
                    </CardHeader>
                    <CardContent className="p-6">
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                        <div>
                          <p className="text-sm text-muted-foreground mb-1">Room Type</p>
                          <p className="font-medium flex items-center gap-2">
                            <Bed className="w-4 h-4 text-primary" />
                            {booking.room_name}
                          </p>
                        </div>
                        <div>
                          <p className="text-sm text-muted-foreground mb-1">Check-in</p>
                          <p className="font-medium flex items-center gap-2">
                            <Calendar className="w-4 h-4 text-primary" />
                            {formatDate(booking.check_in)}
                          </p>
                        </div>
                        <div>
                          <p className="text-sm text-muted-foreground mb-1">Check-out</p>
                          <p className="font-medium flex items-center gap-2">
                            <Calendar className="w-4 h-4 text-primary" />
                            {formatDate(booking.check_out)}
                          </p>
                        </div>
                        <div>
                          <p className="text-sm text-muted-foreground mb-1">Guests</p>
                          <p className="font-medium flex items-center gap-2">
                            <Users className="w-4 h-4 text-primary" />
                            {booking.guests_count} {booking.guests_count === 1 ? 'Guest' : 'Guests'}
                          </p>
                        </div>
                      </div>

                      <div className="mt-6 pt-6 border-t flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                        <div>
                          <p className="text-sm text-muted-foreground">
                            {calculateNights(booking.check_in, booking.check_out)} nights
                          </p>
                          <p className="text-2xl font-serif font-semibold text-primary">
                            ₹{booking.total_amount.toLocaleString()}
                          </p>
                        </div>


                        {booking.status === 'pending' && (
                          <div className="flex items-center gap-3">
                            <p className="text-sm text-muted-foreground italic">
                              Awaiting confirmation
                            </p>
                            <Button 
                              variant="destructive" 
                              size="sm"
                              onClick={() => handleCancelClick(booking)}
                            >
                              <XCircle className="w-4 h-4 mr-1" />
                              Cancel
                            </Button>
                          </div>
                        )}

                        {booking.payment_status === 'paid' && (
                          <Badge variant="default" className="gap-1 bg-green-600 hover:bg-green-700">
                            <Banknote className="w-4 h-4" />
                            Payment Received
                          </Badge>
                        )}

                        {booking.status === 'confirmed' && booking.payment_status !== 'paid' && (
                          <Button onClick={() => handlePayNow(booking)} className="gap-2">
                            <CreditCard className="w-4 h-4" />
                            Pay Now
                          </Button>
                        )}

                        {booking.status === 'completed' && booking.payment_status !== 'paid' && (
                          <Badge variant="outline" className="gap-1">
                            <CheckCircle2 className="w-4 h-4 text-green-500" />
                            Completed
                          </Badge>
                        )}
                      </div>

                      {booking.special_requests && (
                        <div className="mt-4 pt-4 border-t">
                          <p className="text-sm text-muted-foreground mb-1">Special Requests:</p>
                          <p className="text-sm">{booking.special_requests}</p>
                        </div>
                      )}

                      {/* Property Details Toggle */}
                      <div className="mt-4 pt-4 border-t">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="w-full justify-between"
                          onClick={() => {
                            const newExpanded = new Set(expandedBookings);
                            if (newExpanded.has(booking.id)) {
                              newExpanded.delete(booking.id);
                            } else {
                              newExpanded.add(booking.id);
                            }
                            setExpandedBookings(newExpanded);
                          }}
                        >
                          <span className="text-sm font-medium">Property Details</span>
                          {expandedBookings.has(booking.id) ? (
                            <ChevronUp className="w-4 h-4" />
                          ) : (
                            <ChevronDown className="w-4 h-4" />
                          )}
                        </Button>

                        {expandedBookings.has(booking.id) && (
                          <div className="mt-4 space-y-4 bg-secondary/20 rounded-lg p-4">
                            {/* Full Address */}
                            <div>
                              <p className="text-sm text-muted-foreground mb-1">Property Address</p>
                              <p className="text-sm font-medium">
                                {booking.property_address}
                                {booking.property_city && `, ${booking.property_city}`}
                                {booking.property_state && `, ${booking.property_state}`}
                                {booking.property_zip_code && ` - ${booking.property_zip_code}`}
                                {booking.property_country && `, ${booking.property_country}`}
                              </p>
                            </div>

                            {/* Google Maps Link */}
                            <div>
                              <p className="text-sm text-muted-foreground mb-1">Location</p>
                              {booking.property_google_map_link ? (
                                <a
                                  href={booking.property_google_map_link}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-2 text-sm text-primary hover:underline"
                                >
                                  <MapPin className="w-4 h-4" />
                                  View on Google Maps
                                  <ExternalLink className="w-3 h-3" />
                                </a>
                              ) : booking.property_latitude && booking.property_longitude ? (
                                <a
                                  href={`https://www.google.com/maps?q=${booking.property_latitude},${booking.property_longitude}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-2 text-sm text-primary hover:underline"
                                >
                                  <MapPin className="w-4 h-4" />
                                  View on Google Maps
                                  <ExternalLink className="w-3 h-3" />
                                </a>
                              ) : (
                                <a
                                  href={`https://www.google.com/maps/search/${encodeURIComponent(
                                    `${booking.property_address}, ${booking.property_city}, ${booking.property_country}`
                                  )}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-2 text-sm text-primary hover:underline"
                                >
                                  <MapPin className="w-4 h-4" />
                                  Search on Google Maps
                                  <ExternalLink className="w-3 h-3" />
                                </a>
                              )}
                            </div>

                            {/* Property Contact */}
                            <div>
                              <p className="text-sm text-muted-foreground mb-2">Property Contact</p>
                              <div className="space-y-2">
                                {(booking.property_contact_email || booking.owner_email) && (
                                  <a
                                    href={`mailto:${booking.property_contact_email || booking.owner_email}`}
                                    className="flex items-center gap-2 text-sm text-primary hover:underline"
                                  >
                                    <Mail className="w-4 h-4" />
                                    {booking.property_contact_email || booking.owner_email}
                                  </a>
                                )}
                                {(booking.property_contact_phone || booking.owner_phone) && (
                                  <a
                                    href={`tel:${booking.property_contact_phone || booking.owner_phone}`}
                                    className="flex items-center gap-2 text-sm text-primary hover:underline"
                                  >
                                    <Phone className="w-4 h-4" />
                                    {booking.property_contact_phone || booking.owner_phone}
                                  </a>
                                )}
                                {!booking.property_contact_email && !booking.owner_email && 
                                 !booking.property_contact_phone && !booking.owner_phone && (
                                  <p className="text-sm text-muted-foreground italic">
                                    Contact details not available
                                  </p>
                                )}
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Payment Dialog */}
      <Dialog open={paymentDialogOpen} onOpenChange={setPaymentDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Complete Payment</DialogTitle>
            <DialogDescription>
              {selectedBooking && (
                <span>
                  Pay ₹{selectedBooking.total_amount.toLocaleString()} for your booking at {selectedBooking.property_name}
                </span>
              )}
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="cardName">Cardholder Name</Label>
              <Input
                id="cardName"
                placeholder="John Doe"
                value={cardDetails.name}
                onChange={(e) => setCardDetails({ ...cardDetails, name: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="cardNumber">Card Number</Label>
              <Input
                id="cardNumber"
                placeholder="1234 5678 9012 3456"
                value={cardDetails.cardNumber}
                onChange={(e) => setCardDetails({ ...cardDetails, cardNumber: e.target.value })}
                maxLength={19}
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="expiry">Expiry Date</Label>
                <Input
                  id="expiry"
                  placeholder="MM/YY"
                  value={cardDetails.expiry}
                  onChange={(e) => setCardDetails({ ...cardDetails, expiry: e.target.value })}
                  maxLength={5}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="cvv">CVV</Label>
                <Input
                  id="cvv"
                  type="password"
                  placeholder="123"
                  value={cardDetails.cvv}
                  onChange={(e) => setCardDetails({ ...cardDetails, cvv: e.target.value })}
                  maxLength={4}
                />
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setPaymentDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleProcessPayment} disabled={processingPayment}>
              {processingPayment ? (
                <>Processing...</>
              ) : (
                <>
                  <CreditCard className="w-4 h-4 mr-2" />
                  Pay ₹{selectedBooking?.total_amount.toLocaleString()}
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Cancel Booking Confirmation Dialog */}
      <AlertDialog open={cancelDialogOpen} onOpenChange={setCancelDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Cancel Booking</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to cancel your booking at{' '}
              <span className="font-semibold">{bookingToCancel?.property_name}</span>?
              This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={cancellingBooking}>Keep Booking</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleCancelBooking}
              disabled={cancellingBooking}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {cancellingBooking ? 'Cancelling...' : 'Yes, Cancel Booking'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Footer />
    </div>
  );
};

export default MyBookings;
