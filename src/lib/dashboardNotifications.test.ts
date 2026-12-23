import { describe, expect, it } from 'vitest';
import { DashboardNotification, notificationDestination, notificationTable } from './dashboardNotifications';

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
});