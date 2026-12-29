import { describe, expect, it } from 'vitest';
import { DashboardNotification, isGuestNotification, notificationDestination, notificationTable, notificationTitle } from './dashboardNotifications';

const review: DashboardNotification = {
  id: 'alert', read_at: null, created_at: '2026-12-23T07:34:00Z',
  booking_id: null, guest_name: null, check_in: null, check_out: null,
  status: 'pending', property_name: 'Villa', type: 'property_pending_review', property_id: 'property-id',
};

describe('dashboard notification actions', () => {
  it('opens the property that returned to review', () => {
    expect(notificationDestination(review)).toBe('/admin/properties/property-id');
  });
  it('marks the property alert read without changing booking alerts', () => {
    expect(notificationTable(review)).toBe('property_review_notifications');
  });
  it('keeps booking alerts linked to bookings and their original read state table', () => {
    const booking = { ...review, type: 'booking_request', property_id: null, booking_id: 'booking-id' };
    expect(notificationDestination(booking)).toBe('/admin/bookings');
    expect(notificationTable(booking)).toBe('notifications');
  });
  it('titles each guest booking update and sends the guest to My Bookings', () => {
    const titles: Record<string, string> = {
      booking_confirmed: 'Your booking is confirmed',
      booking_cancelled: 'Your booking was cancelled',
      booking_completed: 'Your stay is complete',
      payment_received: 'Payment received',
      refund_processed: 'Your refund was processed',
    };
    for (const [type, title] of Object.entries(titles)) {
      const item = { ...review, type, property_id: null, booking_id: 'booking-id' };
      expect(notificationTitle(item)).toBe(title);
      expect(isGuestNotification(item)).toBe(true);
      expect(notificationDestination(item)).toBe('/my-bookings');
      expect(notificationTable(item)).toBe('notifications');
    }
  });
  it('keeps staff titles and never treats staff alerts as guest alerts', () => {
    const booking = { ...review, type: 'booking_request', property_id: null, booking_id: 'booking-id' };
    expect(notificationTitle(booking)).toBe('New booking request');
    expect(notificationTitle(review)).toBe('Property returned to Pending Review');
    expect(isGuestNotification(booking)).toBe(false);
    expect(isGuestNotification(review)).toBe(false);
  });
});