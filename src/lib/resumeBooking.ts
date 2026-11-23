export interface ResumableBooking {
  status: string;
  payment_status: string;
  check_in: string;
  check_out: string;
  guests_count: number;
  room_count: number;
  selected_meals: string[];
  guest_name: string;
  guest_email: string;
  guest_phone: string | null;
  special_requests: string | null;
}

export const canEditCancelledBooking = (booking: Pick<ResumableBooking, 'status' | 'payment_status'>) =>
  booking.status === 'cancelled' && booking.payment_status === 'pending';

export function resumedGuestDetails(booking: ResumableBooking) {
  const [firstName, ...lastName] = booking.guest_name.trim().split(/\s+/);
  return {
    checkIn: booking.check_in,
    checkOut: booking.check_out,
    adults: booking.guests_count,
    children: 0,
    firstName,
    lastName: lastName.join(' '),
    email: booking.guest_email,
    phone: booking.guest_phone || '',
    specialRequests: booking.special_requests || '',
  };
}