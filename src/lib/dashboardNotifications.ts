export interface DashboardNotification {
  id: string;
  read_at: string | null;
  created_at: string;
  booking_id: string | null;
  guest_name: string | null;
  check_in: string | null;
  check_out: string | null;
  status: string;
  property_name: string;
  type: string;
  property_id?: string | null;
}

/** Staff alert for a new booking request; every other booking alert type belongs to the guest. */
export const STAFF_BOOKING_NOTIFICATION = 'booking_request';

const GUEST_TITLES: Record<string, string> = {
  booking_confirmed: 'Your booking is confirmed',
  booking_cancelled: 'Your booking was cancelled',
  booking_completed: 'Your stay is complete',
  payment_received: 'Payment received',
  refund_processed: 'Your refund was processed',
};

export const isPropertyReviewNotification = (item: DashboardNotification) => item.type === 'property_pending_review';

export const isGuestNotification = (item: DashboardNotification) => item.type in GUEST_TITLES;

export const notificationTitle = (item: DashboardNotification) =>
  isPropertyReviewNotification(item)
    ? 'Property returned to Pending Review'
    : GUEST_TITLES[item.type] ?? (item.type === STAFF_BOOKING_NOTIFICATION ? 'New booking request' : 'Booking update');

export const notificationDestination = (item: DashboardNotification) => {
  if (isPropertyReviewNotification(item) && item.property_id) return `/admin/properties/${item.property_id}`;
  // Only the staff alert opens the dashboard; guests always land on their own bookings.
  return item.type === STAFF_BOOKING_NOTIFICATION ? '/admin/bookings' : '/my-bookings';
};

export const notificationTable = (item: DashboardNotification) =>
  isPropertyReviewNotification(item) ? 'property_review_notifications' : 'notifications';
