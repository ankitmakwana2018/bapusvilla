import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

const { send } = vi.hoisted(() => {
  (globalThis as any).Deno = { env: { get: () => undefined } };
  return { send: vi.fn() };
});
vi.mock('../../supabase/functions/_shared/transactional-email-templates/send-email.ts', () => ({ sendTemplateEmail: send }));
// Load the Deno-only sender at test runtime so the browser typecheck does not follow npm: imports.
type BookingEmailEvent = 'booking_created' | 'booking_confirmed' | 'payment_received' | 'booking_cancelled' | 'refund_processed';
let sendBookingEmail: (admin: any, id: string, event: BookingEmailEvent) => Promise<any>;
beforeAll(async () => {
  const modulePath = '../../supabase/functions/_shared/bookingEmails.ts';
  ({ sendBookingEmail } = await import(modulePath));
});

const booking = {
  id: 'reservation-id', property_id: 'property-id', room_type_id: 'room-id', guest_name: 'Guest',
  guest_email: 'guest@example.com', guest_phone: '1234567890', check_in: '2027-01-01', check_out: '2027-01-03',
  guests_count: 2, total_amount: 11800, payment_status: 'paid', refund_amount: 10000, refund_percentage: 100,
  refund_status: 'processed', razorpay_payment_id: 'payment-id', razorpay_refund_id: 'refund-id', cancelled_at: 'cancel-time', updated_at: 'request-time',
};

function fakeAdmin(overrides: Record<string, any> = {}, property: Record<string, any> | null = { name: 'Villa' }, owner: Record<string, any> | null = null) {
  const logs = new Map<string, { status: string; error?: string | null }>();
  const current = { ...booking, ...overrides };
  return {
    logs,
    from(table: string) {
      let action = 'read'; let payload: any; const filters: Record<string, any> = {};
      const query: any = {
        insert(value: any) { action = 'insert'; payload = value; return query; },
        update(value: any) { action = 'update'; payload = value; return query; },
        select() { return query; }, eq(name: string, value: any) { filters[name] = value; return query; },
        in() { return query; },
        async maybeSingle() { return { data: table === 'bookings' ? current : table === 'properties' ? property : table === 'profiles' ? owner : { name: 'Suite' } }; },
        then(resolve: any, reject: any) {
          let result: any = { data: [], error: null };
          if (table === 'booking_email_log') {
            const key = action === 'insert' ? `${payload.event}:${payload.dedupe_key}` : `${filters.event}:${filters.dedupe_key}`;
            const existing = logs.get(key);
            if (action === 'insert') {
              if (existing) result.error = { code: '23505' };
              else logs.set(key, { status: 'sending' });
            } else if (action === 'update' && existing && (!filters.status || existing.status === filters.status)) {
              logs.set(key, { ...existing, ...payload }); result.data = [{ id: key }];
            }
          } else if (table === 'user_roles') result.data = [{ user_id: 'admin-id' }];
          else if (table === 'profiles') result.data = [{ id: 'admin-id', email: 'admin@example.com' }];
          return Promise.resolve(result).then(resolve, reject);
        },
      };
      return query;
    },
  };
}

beforeEach(() => { send.mockReset(); send.mockResolvedValue({ sent: true }); });
describe('Lovable booking email integration', () => {
  for (const event of ['booking_created', 'booking_confirmed', 'payment_received', 'booking_cancelled', 'refund_processed'] as BookingEmailEvent[]) {
    it(`sends ${event} to the saved guest with the correct template`, async () => {
      const result = await sendBookingEmail(fakeAdmin(), booking.id, event);
      expect(result.sent).toBe(true);
      expect(send.mock.calls[0][0]).toBe(event.replace(/_/g, '-'));
      expect(send.mock.calls[0][1]).toBe(booking.guest_email);
      expect(send.mock.calls[0][2].idempotencyKey).not.toContain(booking.guest_email);
    });
  }
  for (const event of ['booking_created', 'payment_received', 'booking_cancelled'] as BookingEmailEvent[]) {
    it(`sends the requested admin copy for ${event} separately`, async () => {
      await sendBookingEmail(fakeAdmin(), booking.id, event);
      expect(send).toHaveBeenCalledTimes(2);
      expect(send.mock.calls[1][1]).toBe('admin@example.com');
      expect(send.mock.calls[1][2].templateData.forAdmin).toBe(true);
      expect(send.mock.calls[1][2].idempotencyKey).not.toBe(send.mock.calls[0][2].idempotencyKey);
    });
  }
  it('alerts the property owner about a new request with only their base price', async () => {
    const admin = fakeAdmin({ owner_amount: 9000, commission_amount: 1000, commission_percentage: 11 },
      { name: 'Villa', owner_id: 'owner-id' }, { id: 'owner-id', email: 'owner@example.com', is_active: true });
    await sendBookingEmail(admin, booking.id, 'booking_created');
    expect(send).toHaveBeenCalledTimes(3);
    const ownerCall = send.mock.calls[2];
    expect(ownerCall[1]).toBe('owner@example.com');
    expect(ownerCall[2].templateData.forOwner).toBe(true);
    const text = JSON.stringify(ownerCall[2].templateData);
    expect(text).toContain('₹9,000');
    expect(text).not.toContain('11,800');
    expect(text).not.toContain('Commission');
    expect(text).not.toContain('guest@example.com');
  });
  it('gives the admin copy the owner price and commission', async () => {
    await sendBookingEmail(fakeAdmin({ owner_amount: 9000, commission_amount: 1000, commission_percentage: 11 }), booking.id, 'booking_created');
    const rows = send.mock.calls[1][2].templateData.rows;
    expect(rows.find((row: any) => row.label === 'Owner price').value).toBe('₹9,000');
    expect(rows.find((row: any) => row.label === 'Commission').value).toBe('₹1,000 (11%)');
  });
  it('does not email the owner about payments or confirmations', async () => {
    const admin = fakeAdmin({}, { name: 'Villa', owner_id: 'owner-id' }, { id: 'owner-id', email: 'owner@example.com', is_active: true });
    await sendBookingEmail(admin, booking.id, 'payment_received');
    expect(send.mock.calls.some((call: any) => call[1] === 'owner@example.com')).toBe(false);
  });
  it('does not send the same completed event twice', async () => {
    const admin = fakeAdmin();
    await sendBookingEmail(admin, booking.id, 'booking_confirmed');
    expect(await sendBookingEmail(admin, booking.id, 'booking_confirmed')).toEqual({ sent: false, skipped: true });
    expect(send).toHaveBeenCalledTimes(1);
  });
  it('never retries a suppressed guest or treats it as sent', async () => {
    const admin = fakeAdmin();
    send.mockResolvedValue({ sent: false, reason: 'recipient_suppressed' });
    expect((await sendBookingEmail(admin, booking.id, 'booking_confirmed')).sent).toBe(false);
    await sendBookingEmail(admin, booking.id, 'booking_confirmed');
    expect(send).toHaveBeenCalledTimes(1);
    expect([...admin.logs.values()][0].status).toBe('suppressed');
  });
  it('retries a failed event with exactly the same managed idempotency key', async () => {
    const admin = fakeAdmin();
    send.mockRejectedValueOnce(new Error('domain_not_verified'));
    expect((await sendBookingEmail(admin, booking.id, 'booking_confirmed')).sent).toBe(false);
    await sendBookingEmail(admin, booking.id, 'booking_confirmed');
    expect(send).toHaveBeenCalledTimes(2);
    expect(send.mock.calls[0][2].idempotencyKey).toBe(send.mock.calls[1][2].idempotencyKey);
  });
  it('uses saved refund details and does not expose guest contact details in guest rows', async () => {
    await sendBookingEmail(fakeAdmin(), booking.id, 'refund_processed');
    const rows = send.mock.calls[0][2].templateData.rows;
    expect(rows.find((row: any) => row.label === 'Refund').value).toBe('₹10,000 (100%)');
    expect(rows.some((row: any) => row.label === 'Guest')).toBe(false);
  });
  it('shows a Pay Now button in the guest confirmation email while payment is pending', async () => {
    await sendBookingEmail(fakeAdmin({ payment_status: 'pending' }), booking.id, 'booking_confirmed');
    expect(send.mock.calls[0][2].templateData.buttonText).toBe('Pay Now');
  });
  it('includes saved property details in payment receipts for the guest and admin', async () => {
    await sendBookingEmail(fakeAdmin({ room_count: 2 }, {
      name: 'Villa', address: '12 Beach Road', city: 'Goa', state: null, zip_code: '403001', country: 'India',
      contact_phone: '+91 9876543210', contact_email: 'host@example.com',
    }), booking.id, 'payment_received');
    for (const call of send.mock.calls) {
      expect(call[2].templateData.propertyRows).toEqual([
        { label: 'Property name', value: 'Villa' }, { label: 'Address', value: '12 Beach Road, Goa, 403001, India' },
        { label: 'Contact phone', value: '+91 9876543210' }, { label: 'Contact email', value: 'host@example.com' },
        { label: 'Room type', value: 'Suite' }, { label: 'Rooms booked', value: '2' },
      ]);
    }
  });
  it('omits unavailable property contact details without inventing them', async () => {
    await sendBookingEmail(fakeAdmin({}, null), booking.id, 'payment_received');
    expect(send.mock.calls[0][2].templateData.propertyRows).toEqual([
      { label: 'Property name', value: 'BapusVilla stay' }, { label: 'Room type', value: 'Suite' },
      { label: 'Rooms booked', value: '1' },
    ]);
  });
  it('keeps the additional property section limited to payment receipts', async () => {
    await sendBookingEmail(fakeAdmin(), booking.id, 'booking_confirmed');
    expect(send.mock.calls[0][2].templateData.propertyRows).toEqual([]);
  });
  it('keeps the View booking button in the confirmation email once the booking is paid', async () => {
    await sendBookingEmail(fakeAdmin(), booking.id, 'booking_confirmed');
    expect(send.mock.calls[0][2].templateData.buttonText).toBe('View booking');
  });
  it('allows retry of a failed admin copy with stable per-recipient keys', async () => {
    const admin = fakeAdmin();
    send.mockResolvedValueOnce({ sent: true }).mockRejectedValueOnce(new Error('temporary failure'));
    await sendBookingEmail(admin, booking.id, 'booking_created');
    expect([...admin.logs.values()][0].status).toBe('failed');
    await sendBookingEmail(admin, booking.id, 'booking_created');
    expect(send.mock.calls[1][2].idempotencyKey).toBe(send.mock.calls[3][2].idempotencyKey);
  });
});
