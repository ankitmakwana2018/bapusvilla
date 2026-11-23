import { describe, expect, it } from 'vitest';
import { canEditCancelledBooking, resumedGuestDetails } from './resumeBooking';

describe('resume booking edits', () => {
  it('allows editing a cancelled unpaid booking', () => {
    expect(canEditCancelledBooking({ status: 'cancelled', payment_status: 'pending' })).toBe(true);
  });
  it('rejects paid and active reservations', () => {
    expect(canEditCancelledBooking({ status: 'cancelled', payment_status: 'paid' })).toBe(false);
    expect(canEditCancelledBooking({ status: 'confirmed', payment_status: 'pending' })).toBe(false);
  });
  it('restores saved dates, guests and contact details for editing', () => {
    expect(resumedGuestDetails({ status: 'cancelled', payment_status: 'pending', check_in: '2026-12-10', check_out: '2026-12-12', guests_count: 3, room_count: 1, selected_meals: ['lunch'], guest_name: 'Ankit Makwana', guest_email: 'guest@example.com', guest_phone: '1234567890', special_requests: 'Late arrival' })).toEqual({ checkIn: '2026-12-10', checkOut: '2026-12-12', adults: 3, children: 0, firstName: 'Ankit', lastName: 'Makwana', email: 'guest@example.com', phone: '1234567890', specialRequests: 'Late arrival' });
  });
});