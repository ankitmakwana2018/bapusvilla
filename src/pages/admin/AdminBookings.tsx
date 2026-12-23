import { MealBreakdown } from '@/components/property-detail/MealBreakdown';
import { useEffect, useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { 
  Search, 
  FileText,
  MoreHorizontal,
  CheckCircle,
  XCircle,
  Clock,
  Banknote,
  RotateCcw
} from 'lucide-react';
import { notifyBooking, refundStatusLabel, settleCancellation, type RefundOutcome } from '@/lib/bookingNotifications';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { format } from 'date-fns';
import { toast } from 'sonner';
import { AdminCancelBookingDialog } from '@/components/admin/AdminCancelBookingDialog';
import { AdminConfirmBookingDialog } from '@/components/admin/AdminConfirmBookingDialog';
import { bookingConfirmationArgs, canRecordBookingPayment } from '@/lib/bookingPermissions';

// Owners load only their own base price; the commission and listed price stay with the admin.
const SHARED_COLUMNS = 'id, guest_name, guest_email, guest_phone, check_in, check_out, guests_count, room_count, guest_allocation, owner_amount, status, payment_status, properties!inner(name, owner_id), room_types!inner(name)';
const ADMIN_COLUMNS = `${SHARED_COLUMNS}, extra_bed_total, meal_details, meal_total, total_amount, subtotal_amount, tax_amount, commission_percentage, commission_amount, original_total_amount, discount_amount, discount_reason, refund_percentage, refund_amount, refund_status, refund_error`;

interface Booking {
  id: string;
  guest_name: string;
  guest_email: string;
  guest_phone: string | null;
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
  commission_percentage: number;
  commission_amount: number;
  owner_amount: number;
  original_total_amount: number | null;
  discount_amount: number;
  discount_reason: string | null;
  refund_percentage: number | null;
  refund_amount: number | null;
  refund_status: string | null;
  refund_error: string | null;
  status: string;
  payment_status: string;
  property_name: string;
  room_name: string;
}

export default function AdminBookings() {
  const { user, isAdmin } = useAuth();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [bookingToCancel, setBookingToCancel] = useState<Booking | null>(null);
  const [cancelling, setCancelling] = useState(false);
  const [bookingToConfirm, setBookingToConfirm] = useState<Booking | null>(null);
  const [confirming, setConfirming] = useState(false);

  useEffect(() => {
    fetchBookings();
  }, [user, isAdmin]);

  const fetchBookings = async () => {
    if (!user) return;

    try {
      // Admins read the full booking; owners read through a function that returns only their own
      // properties' bookings with their base amount, never the listed total or commission.
      const { data, error } = isAdmin
        ? await supabase.from('bookings').select(ADMIN_COLUMNS as '*').order('created_at', { ascending: false })
        : await supabase.rpc('owner_bookings').order('created_at', { ascending: false });

      if (error) throw error;

      const formattedBookings = ((data || []) as any[]).map(b => ({
        id: b.id,
        guest_name: b.guest_name,
        guest_email: b.guest_email,
        guest_phone: b.guest_phone,
        check_in: b.check_in,
        check_out: b.check_out,
        guests_count: b.guests_count,
        room_count: b.room_count,
        guest_allocation: b.guest_allocation,
        extra_bed_total: Number(b.extra_bed_total ?? 0),
        meal_details: b.meal_details ?? [],
        meal_total: Number(b.meal_total ?? 0),
        total_amount: Number(b.total_amount ?? 0),
        subtotal_amount: Number(b.subtotal_amount ?? 0),
        tax_amount: Number(b.tax_amount ?? 0),
        commission_percentage: Number(b.commission_percentage ?? 0),
        commission_amount: Number(b.commission_amount ?? 0),
        owner_amount: Number(b.owner_amount ?? 0),
        original_total_amount: b.original_total_amount == null ? null : Number(b.original_total_amount),
        discount_amount: Number(b.discount_amount ?? 0),
        discount_reason: b.discount_reason ?? null,
        refund_percentage: b.refund_percentage == null ? null : Number(b.refund_percentage),
        refund_amount: b.refund_amount == null ? null : Number(b.refund_amount),
        refund_status: b.refund_status ?? null,
        refund_error: b.refund_error ?? null,
        status: b.status,
        payment_status: b.payment_status,
        property_name: b.properties?.name || b.property_name || 'Unknown',
        room_name: b.room_types?.name || b.room_name || 'Unknown'
      }));

      setBookings(formattedBookings);
    } catch (error) {
      console.error('Error fetching bookings:', error);
      toast.error('Failed to load bookings');
    } finally {
      setLoading(false);
    }
  };

  const updateBookingStatus = async (bookingId: string, newStatus: 'cancelled' | 'completed') => {
    try {
      // Rejecting and completing go through the database, which checks the caller owns the property or is an admin.
      const { error } = await supabase.rpc(newStatus === 'cancelled' ? 'reject_booking' : 'complete_booking', { _booking_id: bookingId });

      if (error) throw error;

      setBookings(prev => 
        prev.map(b => b.id === bookingId ? { ...b, status: newStatus } : b)
      );
      toast.success(newStatus === 'cancelled' ? 'Booking rejected' : `Booking ${newStatus}`);
      // Email the guest about the change.
      if (newStatus === 'cancelled') void settleCancellation(bookingId);
    } catch (error) {
      console.error('Error updating booking:', error);
      toast.error('Failed to update booking');
    }
  };

  // Owners and admins confirm through the database, which checks who may confirm and reprice.
  const confirmBooking = async (booking: Booking, finalPrice?: number, discountReason?: string) => {
    setConfirming(true);
    try {
      const { data, error } = await supabase.rpc('confirm_booking',
        bookingConfirmationArgs(booking.id, isAdmin, finalPrice, discountReason));
      if (error) throw error;
      const saved = (data ?? {}) as Record<string, unknown>;
      setBookings(prev => prev.map(b => b.id === booking.id ? {
        ...b, status: 'confirmed',
        ...(saved.total_amount !== undefined ? {
          total_amount: Number(saved.total_amount), subtotal_amount: Number(saved.subtotal_amount), tax_amount: Number(saved.tax_amount),
          commission_amount: Number(saved.commission_amount), discount_amount: Number(saved.discount_amount),
          original_total_amount: saved.original_total_amount == null ? null : Number(saved.original_total_amount),
          discount_reason: (saved.discount_reason as string | null) ?? null,
        } : {}),
      } : b));
      const discount = Number(saved.discount_amount ?? 0);
      toast.success(discount > 0
        ? `Booking confirmed with a ₹${discount.toLocaleString('en-IN')} discount. The guest now pays ₹${Number(saved.total_amount).toLocaleString('en-IN')}.`
        : 'Booking confirmed');
      setBookingToConfirm(null);
      void notifyBooking(booking.id, 'booking_confirmed');
    } catch (error) {
      console.error('Error confirming booking:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to confirm booking');
    } finally {
      setConfirming(false);
    }
  };

  const reportRefund = (amount: number, percentage: number, outcome: RefundOutcome | null, prefix: string) => {
    const money = `₹${amount.toLocaleString('en-IN')}`;
    if (!(amount > 0)) toast.success(`${prefix} No refund is due.`);
    else if (outcome?.refund_status === 'processed') toast.success(`${prefix} Refund of ${money} (${percentage}%) sent via Razorpay.`);
    else if (outcome?.refund_status === 'manual') toast.warning(`${prefix} Refund of ${money} needs to be paid manually: no Razorpay payment was found.`);
    else toast.error(`${prefix} Refund of ${money} was not sent${outcome?.refund_error ? `: ${outcome.refund_error}` : '.'} Use "Send Refund via Razorpay" to try again.`);
  };

  const retryRefund = async (booking: Booking) => {
    const outcome = await settleCancellation(booking.id);
    setBookings(prev => prev.map(b => b.id === booking.id
      ? { ...b, refund_status: outcome?.refund_status ?? b.refund_status, refund_error: outcome?.refund_error ?? b.refund_error }
      : b));
    reportRefund(booking.refund_amount ?? 0, booking.refund_percentage ?? 0, outcome, '');
  };

  // Admin cancellation records the refund share the admin chooses.
  const cancelWithRefund = async (refundPercentage: number) => {
    if (!bookingToCancel) return;
    setCancelling(true);
    try {
      const { data, error } = await supabase.rpc('admin_cancel_booking', {
        _booking_id: bookingToCancel.id,
        _refund_percentage: refundPercentage,
      });
      if (error) throw error;
      const summary = data as unknown as { refund_percentage: number; refund_amount: number };
      const refundAmount = Number(summary.refund_amount);
      // Sends the chosen refund back through Razorpay and emails the guest.
      const outcome = await settleCancellation(bookingToCancel.id);
      setBookings(prev => prev.map(b => b.id === bookingToCancel.id
        ? { ...b, status: 'cancelled', refund_percentage: Number(summary.refund_percentage), refund_amount: refundAmount,
            refund_status: outcome?.refund_status ?? (refundAmount > 0 ? 'pending' : 'not_required'), refund_error: outcome?.refund_error ?? null }
        : b));
      reportRefund(refundAmount, Number(summary.refund_percentage), outcome, 'Booking cancelled.');
      setBookingToCancel(null);
    } catch (error) {
      console.error('Error cancelling booking:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to cancel booking');
    } finally {
      setCancelling(false);
    }
  };

  const markPaymentReceived = async (booking: Booking) => {
    if (!canRecordBookingPayment(isAdmin)) {
      toast.error('Only an administrator can mark payment as received');
      return;
    }
    try {
      const { error } = await supabase
        .from('bookings')
        .update({ payment_status: 'paid' })
        .eq('id', booking.id);

      if (error) throw error;

      // Email the guest a payment confirmation.
      if (await notifyBooking(booking.id, 'payment_received')) {
        toast.success('Payment received & confirmation email sent!');
      } else {
        toast.warning('Payment marked as received but email notification failed');
      }

      setBookings(prev => 
        prev.map(b => b.id === booking.id ? { ...b, payment_status: 'paid' } : b)
      );
    } catch (error) {
      console.error('Error updating payment status:', error);
      toast.error('Failed to update payment status');
    }
  };

  const filteredBookings = bookings.filter(booking => {
    const matchesSearch = 
      booking.guest_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      booking.guest_email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      booking.property_name.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesStatus = statusFilter === 'all' || booking.status === statusFilter;
    
    return matchesSearch && matchesStatus;
  });

  const stats = {
    total: bookings.length,
    pending: bookings.filter(b => b.status === 'pending').length,
    confirmed: bookings.filter(b => b.status === 'confirmed').length,
    revenue: bookings
      .filter(b => b.payment_status === 'paid')
      .reduce((sum, b) => sum + (isAdmin ? b.total_amount : b.owner_amount), 0)
  };

  const getStatusBadge = (status: string) => {
    const config: Record<string, { variant: 'default' | 'secondary' | 'destructive' | 'outline', icon: typeof Clock }> = {
      pending: { variant: 'secondary', icon: Clock },
      confirmed: { variant: 'default', icon: CheckCircle },
      completed: { variant: 'outline', icon: CheckCircle },
      cancelled: { variant: 'destructive', icon: XCircle }
    };
    const { variant, icon: Icon } = config[status] || config.pending;
    return (
      <Badge variant={variant} className="gap-1">
        <Icon className="w-3 h-3" />
        {status}
      </Badge>
    );
  };

  const getPaymentBadge = (paymentStatus: string) => {
    if (paymentStatus === 'paid') {
      return (
        <Badge variant="default" className="gap-1 bg-green-600 hover:bg-green-700">
          <Banknote className="w-3 h-3" />
          Paid
        </Badge>
      );
    }
    return (
      <Badge variant="secondary" className="gap-1">
        <Clock className="w-3 h-3" />
        Pending
      </Badge>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="heading-section text-foreground">Bookings</h1>
        <p className="text-muted-foreground mt-1">
          Manage all booking requests and reservations
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="text-2xl font-serif font-semibold text-foreground">{stats.total}</div>
            <p className="text-sm text-muted-foreground">Total Bookings</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-2xl font-serif font-semibold text-orange-600">{stats.pending}</div>
            <p className="text-sm text-muted-foreground">Pending Approval</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-2xl font-serif font-semibold text-green-600">{stats.confirmed}</div>
            <p className="text-sm text-muted-foreground">Confirmed</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-2xl font-serif font-semibold text-foreground">₹{stats.revenue.toLocaleString()}</div>
            <p className="text-sm text-muted-foreground">Paid Revenue</p>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Search by guest name, email, or property..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-full sm:w-[180px]">
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="confirmed">Confirmed</SelectItem>
                <SelectItem value="cancelled">Cancelled</SelectItem>
                <SelectItem value="completed">Completed</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Bookings Table */}
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Guest</TableHead>
                <TableHead>Property</TableHead>
                <TableHead>Room</TableHead>
                <TableHead>Dates</TableHead>
                <TableHead>Guests</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Payment</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={9} className="text-center py-12">
                    Loading...
                  </TableCell>
                </TableRow>
              ) : filteredBookings.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={9} className="text-center py-12">
                    <div className="flex flex-col items-center gap-4">
                      <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center">
                        <FileText className="w-8 h-8 text-muted-foreground" />
                      </div>
                      <div>
                        <p className="text-muted-foreground font-medium">No bookings found</p>
                        <p className="text-sm text-muted-foreground mt-1">
                          {searchTerm || statusFilter !== 'all' 
                            ? 'Try adjusting your search or filters'
                            : 'Bookings will appear here once guests start making reservations.'}
                        </p>
                      </div>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                filteredBookings.map(booking => (
                  <TableRow key={booking.id}>
                    <TableCell>
                      <div>
                        <p className="font-medium">{booking.guest_name}</p>
                        <p className="text-sm text-muted-foreground">{booking.guest_email}</p>
                      </div>
                    </TableCell>
                    <TableCell>{booking.property_name}</TableCell>
                    <TableCell>{booking.room_name} × {booking.room_count}</TableCell>
                    <TableCell>
                      <div className="text-sm">
                        <p>{format(new Date(booking.check_in), 'MMM d')}</p>
                        <p className="text-muted-foreground">to {format(new Date(booking.check_out), 'MMM d, yyyy')}</p>
                      </div>
                    </TableCell>
                    <TableCell>{booking.guests_count}
                      {booking.guest_allocation && <p className="text-xs text-muted-foreground">{booking.guest_allocation.map((count, i) => `Room ${i + 1}: ${count}`).join(' · ')}</p>}
                    </TableCell>
                    {isAdmin ? (
                      <TableCell className="font-medium">₹{booking.total_amount.toLocaleString()}
                        {booking.discount_amount > 0 && booking.original_total_amount !== null && (
                          <p className="text-xs text-green-700" title={booking.discount_reason ?? undefined}>
                            Was ₹{booking.original_total_amount.toLocaleString()} · Discount ₹{booking.discount_amount.toLocaleString()}
                            {booking.discount_reason && <span className="block text-muted-foreground">{booking.discount_reason}</span>}
                          </p>
                        )}
                        <p className="text-xs text-muted-foreground">Owner price ₹{booking.owner_amount.toLocaleString()}</p>
                        <p className="text-xs text-muted-foreground">Commission ₹{booking.commission_amount.toLocaleString()} ({booking.commission_percentage}%)</p>
                        <p className="text-xs text-muted-foreground">Tax ₹{booking.tax_amount.toLocaleString()}</p>
                        <MealBreakdown value={booking.meal_details} />
                        {booking.extra_bed_total > 0 && <p className="text-xs text-muted-foreground">Includes ₹{booking.extra_bed_total.toLocaleString()} extra beds</p>}
                        {booking.status === 'cancelled' && booking.payment_status === 'paid' && booking.refund_amount !== null && <p className="text-xs text-destructive">Refund ₹{booking.refund_amount.toLocaleString()} ({booking.refund_percentage}%)
                          {booking.refund_amount > 0 && refundStatusLabel(booking.refund_status, 'admin') && <span className="block text-muted-foreground" title={booking.refund_error ?? undefined}>{refundStatusLabel(booking.refund_status, 'admin')}</span>}
                        </p>}
                      </TableCell>
                    ) : (
                      <TableCell className="font-medium">₹{booking.owner_amount.toLocaleString()}
                        <p className="text-xs text-muted-foreground">Your price, before tax</p>
                      </TableCell>
                    )}
                    <TableCell>{getStatusBadge(booking.status)}</TableCell>
                    <TableCell>{getPaymentBadge(booking.payment_status)}</TableCell>
                    <TableCell className="text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon">
                            <MoreHorizontal className="w-4 h-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          {booking.status === 'pending' && (
                            <>
                              <DropdownMenuItem disabled={confirming} onClick={() => isAdmin ? setBookingToConfirm(booking) : confirmBooking(booking)}>
                                <CheckCircle className="w-4 h-4 mr-2" />
                                Confirm Booking
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => isAdmin ? setBookingToCancel(booking) : updateBookingStatus(booking.id, 'cancelled')}>
                                <XCircle className="w-4 h-4 mr-2" />
                                Reject Booking
                              </DropdownMenuItem>
                            </>
                          )}
                          {booking.status === 'confirmed' && (
                            <DropdownMenuItem onClick={() => updateBookingStatus(booking.id, 'completed')}>
                              <CheckCircle className="w-4 h-4 mr-2" />
                              Mark Completed
                            </DropdownMenuItem>
                          )}
                          {booking.status === 'confirmed' && isAdmin && (
                            <DropdownMenuItem onClick={() => setBookingToCancel(booking)}>
                              <XCircle className="w-4 h-4 mr-2" />
                              Cancel Booking
                            </DropdownMenuItem>
                          )}
                          {isAdmin && booking.status === 'cancelled' && booking.payment_status === 'paid' && (booking.refund_amount ?? 0) > 0 && booking.refund_status !== 'processed' && (
                            <DropdownMenuItem onClick={() => retryRefund(booking)}>
                              <RotateCcw className="w-4 h-4 mr-2" />
                              Send Refund via Razorpay
                            </DropdownMenuItem>
                          )}
                          {canRecordBookingPayment(isAdmin) && booking.payment_status !== 'paid' && booking.status !== 'cancelled' && (
                            <>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem onClick={() => markPaymentReceived(booking)}>
                                <Banknote className="w-4 h-4 mr-2" />
                                Mark Payment Received (Cash)
                              </DropdownMenuItem>
                            </>
                          )}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {isAdmin && <AdminConfirmBookingDialog
        booking={bookingToConfirm}
        busy={confirming}
        onClose={() => setBookingToConfirm(null)}
        onConfirm={(finalPrice, reason) => bookingToConfirm && confirmBooking(bookingToConfirm, finalPrice, reason)}
      />}

      <AdminCancelBookingDialog
        booking={bookingToCancel}
        busy={cancelling}
        onClose={() => setBookingToCancel(null)}
        onConfirm={cancelWithRefund}
      />
    </div>
  );
}
