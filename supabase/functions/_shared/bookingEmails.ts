// Builds and sends the booking notification emails (guest + admin copy) and logs each one
// so the same event is never emailed twice.
// deno-lint-ignore-file no-explicit-any
import { sendTemplateEmail } from './transactional-email-templates/send-email.ts';
export type BookingEmailEvent =
  | 'booking_created'
  | 'booking_confirmed'
  | 'payment_received'
  | 'booking_cancelled'
  | 'refund_processed';

const SITE_URL = (Deno.env.get('SITE_URL') || 'https://bapusvilla.lovable.app').replace(/\/$/, '');
const ADMIN_COPY_EVENTS: BookingEmailEvent[] = ['booking_created', 'payment_received', 'booking_cancelled'];

const money = (value: unknown) => `₹${Number(value ?? 0).toLocaleString('en-IN')}`;
const day = (value: string) =>
  new Date(`${value}T00:00:00Z`).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

function dedupeKey(event: BookingEmailEvent, b: any): string {
  switch (event) {
    case 'booking_created': return String(b.updated_at ?? '');
    case 'booking_confirmed': return String(b.cancelled_at ?? '');
    case 'payment_received': return String(b.razorpay_payment_id ?? 'offline');
    case 'booking_cancelled': return String(b.cancelled_at ?? b.updated_at ?? '');
    case 'refund_processed': return String(b.razorpay_refund_id ?? '');
  }
}

function refundLine(b: any): string {
  const amount = Number(b.refund_amount ?? 0);
  if (b.payment_status !== 'paid') return '';
  if (!(amount > 0)) return 'As per the cancellation policy, no refund applies to this cancellation.';
  if (b.refund_status === 'processed') {
    return `A refund of ${money(amount)} has been sent to your original payment method. It usually reaches your account within 5–7 working days.`;
  }
  return `A refund of ${money(amount)} is due on this booking. Our team is processing it and will update you shortly.`;
}

function content(event: BookingEmailEvent, b: any): { subject: string; title: string; intro: string; extra: string } {
  const paid = b.payment_status === 'paid';
  switch (event) {
    case 'booking_created':
      return { subject: 'We received your booking request', title: 'Booking request received',
        intro: 'Thank you for booking with BapusVilla. We have received your request and will confirm it shortly.', extra: '' };
    case 'booking_confirmed':
      return { subject: 'Your booking is confirmed', title: 'Booking confirmed',
        intro: 'Good news! Your booking has been confirmed.',
        extra: paid ? '' : 'Please complete your payment from My Bookings to secure your stay.' };
    case 'payment_received':
      return { subject: 'Payment received for your booking', title: 'Payment received',
        intro: 'We have received your payment. Your stay is confirmed and we look forward to hosting you.', extra: '' };
    case 'booking_cancelled':
      return { subject: 'Your booking has been cancelled', title: 'Booking cancelled',
        intro: b.cancelled_by === 'admin' ? 'Your booking has been cancelled by our team.' : 'Your booking has been cancelled.',
        extra: refundLine(b) };
    case 'refund_processed':
      return { subject: 'Your refund is on its way', title: 'Refund sent',
        intro: `A refund of ${money(b.refund_amount)} has been sent to your original payment method. It usually reaches your account within 5–7 working days.`,
        extra: '' };
  }
}

type Audience = 'guest' | 'admin' | 'owner';

function templateData(event: BookingEmailEvent, b: any, propertyName: string, roomName: string, audience: Audience, property: any) {
  const forAdmin = audience === 'admin';
  const forOwner = audience === 'owner';
  const c = forOwner
    ? { ...content(event, b), intro: 'A guest has requested a booking at your property. Please confirm or reject it from your dashboard.' }
    : content(event, b);
  const discount = Number(b.discount_amount ?? 0);
  const rows = [
    { label: 'Booking ID', value: String(b.id).slice(0, 8).toUpperCase() },
    { label: 'Property', value: propertyName }, { label: 'Room', value: roomName },
    { label: 'Check-in', value: day(b.check_in) }, { label: 'Check-out', value: day(b.check_out) },
    { label: 'Guests', value: String(b.guests_count) },
    // The owner only ever sees their own base price, never the commission or the listed price.
    ...(forOwner ? [{ label: 'Your price (before tax)', value: money(b.owner_amount) }, { label: 'Guest', value: String(b.guest_name) }]
      : [...(discount > 0 ? [{ label: 'Discount', value: money(discount) }] : []), { label: 'Total amount', value: money(b.total_amount) }]),
    ...(forAdmin ? [{ label: 'Owner price', value: money(b.owner_amount) },
      { label: 'Commission', value: `${money(b.commission_amount)} (${Number(b.commission_percentage ?? 0)}%)` }] : []),
    ...(event === 'booking_cancelled' || event === 'refund_processed'
      ? (b.payment_status === 'paid' && b.refund_amount != null ? [{ label: 'Refund', value: `${money(b.refund_amount)} (${Number(b.refund_percentage ?? 0)}%)` }] : []) : []),
    ...(forAdmin ? [{ label: 'Guest', value: `${b.guest_name} · ${b.guest_email}${b.guest_phone ? ` · ${b.guest_phone}` : ''}` }] : []),
  ];
  // A confirmed booking that is still unpaid needs the guest to pay, so its button says so.
  const needsPayment = event === 'booking_confirmed' && audience === 'guest' && b.payment_status !== 'paid';
  const address = [property?.address, property?.city, property?.state, property?.zip_code, property?.country]
    .filter((value) => typeof value === 'string' && value.trim()).map((value: string) => value.trim()).join(', ');
  const propertyRows = event === 'payment_received' ? [
    { label: 'Property name', value: propertyName },
    ...(address ? [{ label: 'Address', value: address }] : []),
    ...(property?.contact_phone ? [{ label: 'Contact phone', value: property.contact_phone }] : []),
    ...(property?.contact_email ? [{ label: 'Contact email', value: property.contact_email }] : []),
    { label: 'Room type', value: roomName },
    { label: 'Rooms booked', value: String(b.room_count ?? 1) },
  ] : [];
  return { guestName: b.guest_name, intro: c.intro, extra: forOwner ? '' : c.extra, rows, forAdmin, forOwner,
    propertyRows,
    buttonText: needsPayment ? 'Pay Now' : forOwner ? 'Review booking' : 'View booking',
    bookingUrl: `${SITE_URL}/${forAdmin || forOwner ? 'admin/bookings' : 'my-bookings'}` };
}

/** Every recipient has its own managed idempotency key; never include personal data in that key. */
async function sendNotice(event: BookingEmailEvent, b: any, key: string, recipient: string, audience: string, data: Record<string, unknown>) {
  return await sendTemplateEmail(event.replace(/_/g, '-'), recipient, {
    templateData: data,
    idempotencyKey: `booking-${b.id}-${event}-${key || 'initial'}-${audience}`,
  });
}

export interface EmailResult { sent: boolean; skipped?: boolean; error?: string }

/** Sends one notification for a booking. Never throws. `admin` is a service-role client. */
export async function sendBookingEmail(admin: any, bookingId: string, event: BookingEmailEvent): Promise<EmailResult> {
  try {
    const { data: b } = await admin.from('bookings').select('*').eq('id', bookingId).maybeSingle();
    if (!b) return { sent: false, error: 'Booking not found' };
    const key = dedupeKey(event, b);

    const { error: logError } = await admin.from('booking_email_log')
      .insert({ booking_id: bookingId, event, dedupe_key: key, recipient: b.guest_email });
    if (logError) {
      if (logError.code !== '23505') return { sent: false, error: logError.message };
      // Already logged: only a previously failed send may be retried.
      const { data: retry } = await admin.from('booking_email_log').update({ status: 'sending', error: null })
        .eq('booking_id', bookingId).eq('event', event).eq('dedupe_key', key).eq('status', 'failed').select('id');
      if (!retry?.length) return { sent: false, skipped: true };
    }

    const [{ data: property }, { data: room }] = await Promise.all([
      admin.from('properties').select('name, owner_id, address, city, state, zip_code, country, contact_phone, contact_email').eq('id', b.property_id).maybeSingle(),
      admin.from('room_types').select('name').eq('id', b.room_type_id).maybeSingle(),
    ]);
    const propertyName = property?.name ?? 'BapusVilla stay';
    const roomName = room?.name ?? 'Room';

    let guestSent = false;
    let guestSuppressed = false;
    const failures: string[] = [];
    try {
      const result = await sendNotice(event, b, key, b.guest_email, 'guest', templateData(event, b, propertyName, roomName, 'guest', property));
      guestSent = result.sent;
      guestSuppressed = 'reason' in result && result.reason === 'recipient_suppressed';
    } catch (error) {
      failures.push(error instanceof Error ? error.message : 'Guest email failed');
    }

    const adminEmails = new Set<string>();
    if (ADMIN_COPY_EVENTS.includes(event)) {
      const { data: roles, error: rolesError } = await admin.from('user_roles').select('user_id').eq('role', 'admin');
      if (rolesError) failures.push('Could not load admin recipients');
      const ids = [...new Set((roles ?? []).map((r: any) => r.user_id))];
      if (ids.length) {
        const { data: admins, error: adminsError } = await admin.from('profiles').select('id, email').in('id', ids).eq('is_active', true);
        if (adminsError) failures.push('Could not load admin email addresses');
        const unique = new Map<string, any>();
        for (const profile of admins ?? []) if (profile.email) unique.set(profile.email, profile);
        for (const profile of unique.values()) {
          adminEmails.add(String(profile.email).toLowerCase());
          try {
            await sendNotice(event, b, key, profile.email, `admin-${profile.id}`, templateData(event, b, propertyName, roomName, 'admin', property));
          } catch (error) {
            failures.push(error instanceof Error ? error.message : 'Admin email failed');
          }
        }
      }
    }
    // A new booking request also alerts the property's owner, unless they already got the admin copy.
    if (event === 'booking_created' && property?.owner_id) {
      const { data: owner } = await admin.from('profiles').select('id, email, is_active').eq('id', property.owner_id).maybeSingle();
      if (owner?.email && owner.is_active !== false && !adminEmails.has(String(owner.email).toLowerCase())) {
        try {
          await sendNotice(event, b, key, owner.email, `owner-${owner.id}`, templateData(event, b, propertyName, roomName, 'owner', property));
        } catch (error) {
          failures.push(error instanceof Error ? error.message : 'Owner email failed');
        }
      }
    }
    // Keep the existing audit record, not an email queue. Failed events can be retried;
    // managed idempotency prevents recipients already accepted from getting another email.
    const error = failures.length ? failures.join('; ') : null;
    await admin.from('booking_email_log').update({ status: error ? 'failed' : guestSuppressed ? 'suppressed' : 'sent', error })
      .eq('booking_id', bookingId).eq('event', event).eq('dedupe_key', key);
    if (error) console.error(`Booking email ${event} failed: ${error}`);
    return { sent: guestSent, ...(error ? { error } : {}) };
  } catch (error) {
    console.error('sendBookingEmail error:', error);
    return { sent: false, error: error instanceof Error ? error.message : 'Email failed' };
  }
}
