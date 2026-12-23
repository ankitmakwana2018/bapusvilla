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
  property_id: string | null;
}

export const isPropertyReviewNotification = (item: DashboardNotification) => item.type === 'property_pending_review';

export const notificationDestination = (item: DashboardNotification) =>
  isPropertyReviewNotification(item) && item.property_id
    ? `/admin/properties/${item.property_id}`
    : '/admin/bookings';

export const notificationTable = (item: DashboardNotification) =>
  isPropertyReviewNotification(item) ? 'property_review_notifications' : 'notifications';