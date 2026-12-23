import { MealBreakdown } from '@/components/property-detail/MealBreakdown';
import { canViewPropertyDetails } from '@/lib/bookingDetails';
import { canEditCancelledBooking } from '@/lib/resumeBooking';
import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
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
  ChevronUp,
  Loader2
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';
import { CancelBookingDialog, type RefundSummary } from '@/components/bookings/CancelBookingDialog';
import { refundStatusLabel, settleCancellation } from '@/lib/bookingNotifications';
import { useRazorpay } from '@/hooks/useRazorpay';

interface Booking {
  id: string;
  property_id: string;
  room_type_id: string;
  check_in: string;
  check_out: string;
  guests_count: number;
  room_count: number;
  guest_allocation: number[] | null;
  extra_bed_total: number;
  meal_details: unknown;
  meal_total: number;
  total_amount: number;
  subtotal_amount: number;
  tax_amount: number;
  original_total_amount: number | null;
  discount_amount: number;
  refund_percentage: number | null;
  refund_amount: number | null;
  refund_status: string | null;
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
  const { initiatePayment, isLoading: paymentLoading } = useRazorpay();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [cancelDialogOpen, setCancelDialogOpen] = useState(false);
  const [bookingToCancel, setBookingToCancel] = useState<Booking | null>(null);
  const [cancellingBooking, setCancellingBooking] = useState(false);
  const [cancelResult, setCancelResult] = useState<RefundSummary | null>(null);
  const [expandedBookings, setExpandedBookings] = useState<Set<string>>(new Set());
  const [payingBookingId, setPayingBookingId] = useState<string | null>(null);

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
          room_count,
          guest_allocation,
          extra_bed_total,
          meal_details,
          meal_total,
          total_amount,
          subtotal_amount,
          tax_amount,
          original_total_amount,
          discount_amount,
          refund_percentage,
          refund_amount,
          refund_status,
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
          room_count: b.room_count,
          guest_allocation: b.guest_allocation,
          extra_bed_total: Number(b.extra_bed_total),
          meal_details: b.meal_details,
          meal_total: Number(b.meal_total),
          total_amount: Number(b.total_amount),
          subtotal_amount: Number(b.subtotal_amount),
          tax_amount: Number(b.tax_amount),
          original_total_amount: b.original_total_amount === null ? null : Number(b.original_total_amount),
          discount_amount: Number(b.discount_amount),
          refund_percentage: b.refund_percentage === null ? null : Number(b.refund_percentage),
          refund_amount: b.refund_amount === null ? null : Number(b.refund_amount),
          refund_status: b.refund_status,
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
    setPayingBookingId(booking.id);
    initiatePayment({
      amount: booking.total_amount,
      bookingId: booking.id,
      guestName: booking.guest_name,
      guestEmail: booking.guest_email,
      guestPhone: booking.guest_phone || undefined,
      propertyName: booking.property_name,
      onSuccess: () => {
        setBookings(prev =>
          prev.map(b => b.id === booking.id ? { ...b, payment_status: 'paid', status: 'confirmed' } : b)
        );
        setPayingBookingId(null);
      },
      onFailure: () => {
        setPayingBookingId(null);
      },
      onDismiss: () => {
        setPayingBookingId(null);
      },
    });
  };

  const handleCancelClick = (booking: Booking) => {
    setCancelResult(null);
    setBookingToCancel(booking);
    setCancelDialogOpen(true);
  };

  const handleResumeBooking = (booking: Booking) => {
    navigate(`/booking?${new URLSearchParams({ property: booking.property_id, resume: booking.id })}`);
  };

  const handleCancelBooking = async () => {
    if (!bookingToCancel) return;

    setCancellingBooking(true);

    try {
      const { data, error } = await supabase.rpc('cancel_booking_with_refund', { _booking_id: bookingToCancel.id });

      if (error) throw error;

      const summary = data as unknown as RefundSummary;
      // Sends the saved refund back through Razorpay and emails the guest.
      const outcome = await settleCancellation(bookingToCancel.id);
      const refundStatus = outcome?.refund_status ?? (Number(summary.refund_amount) > 0 ? 'pending' : 'not_required');
      setBookings(prev =>
        prev.map(b => b.id === bookingToCancel.id
          ? { ...b, status: 'cancelled', refund_percentage: Number(summary.refund_percentage), refund_amount: Number(summary.refund_amount), refund_status: refundStatus }
          : b)
      );
      setCancelResult({ refund_percentage: Number(summary.refund_percentage), refund_amount: Number(summary.refund_amount), paid: summary.paid === true, refund_status: refundStatus });
      toast.success(summary.paid
        ? `Booking cancelled. Refund: ₹${Number(summary.refund_amount).toLocaleString('en-IN')} (${Number(summary.refund_percentage)}%)`
        : 'Booking cancelled successfully');
    } catch (error) {
      console.error('Error cancelling booking:', error);
      toast.error('Failed to cancel booking. Please try again.');
    } finally {
      setCancellingBooking(false);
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
              <Button variant="outline" size="sm" className="mt-4" asChild>
                <Link to="/account">Account Settings</Link>
              </Button>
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
                            {booking.room_name} × {booking.room_count}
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

                      {booking.guest_allocation && <div className="mt-4 text-sm text-muted-foreground space-y-1">
                        {booking.guest_allocation.map((count, i) => <p key={i}>Room {i + 1}: {count} guests</p>)}
                        {booking.extra_bed_total > 0 && <p>Extra-bed charges included: ₹{booking.extra_bed_total.toLocaleString()}</p>}
                      </div>}
                      <div className="mt-4"><MealBreakdown value={booking.meal_details} /></div>
                      <div className="mt-6 pt-6 border-t flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                        <div>
                          <p className="text-sm text-muted-foreground">
                            {calculateNights(booking.check_in, booking.check_out)} nights
                          </p>
                          <p className="text-2xl font-serif font-semibold text-primary">
                            ₹{booking.total_amount.toLocaleString()}
                          </p>
                          {booking.discount_amount > 0 && booking.original_total_amount !== null && (
                            <p className="text-sm text-muted-foreground">
                              <span className="line-through">₹{booking.original_total_amount.toLocaleString()}</span>{' '}
                              <span className="text-green-700 font-medium">Discount ₹{booking.discount_amount.toLocaleString()} applied</span>
                            </p>
                          )}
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

                        {booking.status === 'confirmed' && (
                          <Button variant="outline" size="sm" onClick={() => handleCancelClick(booking)}>
                            <XCircle className="w-4 h-4 mr-1" />
                            Cancel Booking
                          </Button>
                        )}

                        {booking.status === 'cancelled' && booking.payment_status === 'paid' && booking.refund_amount !== null && (
                          <p className="text-sm text-muted-foreground">
                            Refund: <span className="font-semibold text-foreground">₹{booking.refund_amount.toLocaleString('en-IN')}</span> ({booking.refund_percentage}%)
                            {booking.refund_amount > 0 && refundStatusLabel(booking.refund_status, 'guest') && (
                              <span className="block text-xs">{refundStatusLabel(booking.refund_status, 'guest')}</span>
                            )}
                          </p>
                        )}

                        {canEditCancelledBooking(booking) && (
                          <Button size="sm" variant="outline" onClick={() => handleResumeBooking(booking)}>
                            Resume Booking
                          </Button>
                        )}

                        {booking.payment_status === 'paid' && (
                          <Badge variant="default" className="gap-1 bg-green-600 hover:bg-green-700">
                            <Banknote className="w-4 h-4" />
                            Payment Received
                          </Badge>
                        )}

                        {booking.status === 'confirmed' && booking.payment_status !== 'paid' && (
                          <Button 
                            onClick={() => handlePayNow(booking)} 
                            className="gap-2"
                            disabled={payingBookingId === booking.id || paymentLoading}
                          >
                            {payingBookingId === booking.id ? (
                              <>
                                <Loader2 className="w-4 h-4 animate-spin" />
                                Processing...
                              </>
                            ) : (
                              <>
                                <CreditCard className="w-4 h-4" />
                                Pay Now
                              </>
                            )}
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

                      {/* Property details are revealed only after payment confirmation. */}
                      <div className="mt-4 pt-4 border-t">
                        {canViewPropertyDetails(booking.payment_status) ? (
                          <>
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
                          </>
                        ) : (
                          <p className="text-sm text-muted-foreground text-center">
                            Property details will be available after payment confirmation.
                          </p>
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

      {/* Cancel Booking Confirmation Dialog */}
      <CancelBookingDialog
        booking={bookingToCancel}
        open={cancelDialogOpen}
        busy={cancellingBooking}
        result={cancelResult}
        onOpenChange={setCancelDialogOpen}
        onConfirm={handleCancelBooking}
      />

      <Footer />
    </div>
  );
};

export default MyBookings;
