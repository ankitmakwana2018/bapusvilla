// Builds and sends the booking notification emails (guest + admin copy) and logs each one
// so the same event is never emailed twice.
// deno-lint-ignore-file no-explicit-any
export type BookingEmailEvent =
  | 'booking_created'
  | 'booking_confirmed'
  | 'payment_received'
  | 'booking_cancelled'
  | 'refund_processed';

const FROM = Deno.env.get('EMAIL_FROM') || 'BapusVilla <onboarding@resend.dev>';
const SITE_URL = (Deno.env.get('SITE_URL') || 'https://bapusvilla.lovable.app').replace(/\/$/, '');
const ADMIN_COPY_EVENTS: BookingEmailEvent[] = ['booking_created', 'payment_received', 'booking_cancelled'];

const esc = (value: unknown) =>
  String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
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

function render(event: BookingEmailEvent, b: any, propertyName: string, roomName: string, forAdmin: boolean): { subject: string; html: string } {
  const c = content(event, b);
  const row = (label: string, value: string) =>
    `<tr><td style="padding:8px 0;color:#666666;border-bottom:1px solid #eeeeee;">${esc(label)}</td><td style="padding:8px 0;font-weight:600;color:#222222;text-align:right;border-bottom:1px solid #eeeeee;">${esc(value)}</td></tr>`;
  const rows = [
    row('Booking ID', String(b.id).slice(0, 8).toUpperCase()),
    row('Property', propertyName),
    row('Room', roomName),
    row('Check-in', day(b.check_in)),
    row('Check-out', day(b.check_out)),
    row('Guests', String(b.guests_count)),
    row('Total amount', money(b.total_amount)),
    ...(event === 'booking_cancelled' || event === 'refund_processed'
      ? (b.payment_status === 'paid' && b.refund_amount !== null ? [row('Refund', `${money(b.refund_amount)} (${Number(b.refund_percentage ?? 0)}%)`)] : [])
      : []),
    ...(forAdmin ? [row('Guest', `${b.guest_name} · ${b.guest_email}${b.guest_phone ? ` · ${b.guest_phone}` : ''}`)] : []),
  ].join('');
  const html = `<!DOCTYPE html><html><body style="margin:0;background:#ffffff;font-family:Arial,Helvetica,sans-serif;color:#333333;line-height:1.6;">
<div style="max-width:600px;margin:0 auto;padding:20px;">
  <div style="background:#1a1a2e;color:#ffffff;padding:28px;text-align:center;border-radius:10px 10px 0 0;">
    <h1 style="margin:0;font-size:24px;">${esc(c.title)}</h1>
  </div>
  <div style="background:#f8f9fa;padding:28px;border-radius:0 0 10px 10px;">
    <p>${forAdmin ? 'Admin copy of a guest notification.' : `Dear ${esc(b.guest_name)},`}</p>
    <p>${esc(c.intro)}</p>
    <table style="width:100%;border-collapse:collapse;background:#ffffff;border-radius:8px;padding:16px;margin:16px 0;" cellpadding="0" cellspacing="0"><tbody>${rows}</tbody></table>
    ${c.extra ? `<p>${esc(c.extra)}</p>` : ''}
    <p style="text-align:center;margin:24px 0;"><a href="${SITE_URL}/${forAdmin ? 'admin/bookings' : 'my-bookings'}" style="background:#0f766e;color:#ffffff;text-decoration:none;padding:12px 24px;border-radius:6px;display:inline-block;">View booking</a></p>
    <p style="text-align:center;color:#888888;font-size:13px;margin:0;">Thank you for choosing BapusVilla.<br>This is an automated email.</p>
  </div>
</div></body></html>`;
  return { subject: forAdmin ? `[Admin] ${c.subject} – ${b.guest_name}` : c.subject, html };
}

async function resendSend(to: string[], subject: string, html: string): Promise<string | null> {
  const key = Deno.env.get('RESEND_API_KEY');
  if (!key) return 'Email service is not configured';
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
      body: JSON.stringify({ from: FROM, to, subject, html }),
    });
    if (res.ok) return null;
    const body = await res.text();
    return `[${res.status}] ${body.slice(0, 400)}`;
  } catch (error) {
    return error instanceof Error ? error.message : 'Email request failed';
  }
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
      admin.from('properties').select('name').eq('id', b.property_id).maybeSingle(),
      admin.from('room_types').select('name').eq('id', b.room_type_id).maybeSingle(),
    ]);
    const propertyName = property?.name ?? 'BapusVilla stay';
    const roomName = room?.name ?? 'Room';

    const guestMail = render(event, b, propertyName, roomName, false);
    const error = await resendSend([b.guest_email], guestMail.subject, guestMail.html);
    await admin.from('booking_email_log').update({ status: error ? 'failed' : 'sent', error })
      .eq('booking_id', bookingId).eq('event', event).eq('dedupe_key', key);
    if (error) console.error(`Booking email ${event} to guest failed: ${error}`);

    if (ADMIN_COPY_EVENTS.includes(event)) {
      const { data: roles } = await admin.from('user_roles').select('user_id').eq('role', 'admin');
      const ids = (roles ?? []).map((r: any) => r.user_id);
      if (ids.length) {
        const { data: admins } = await admin.from('profiles').select('email').in('id', ids).eq('is_active', true);
        const emails = [...new Set((admins ?? []).map((p: any) => p.email).filter(Boolean))] as string[];
        const adminMail = render(event, b, propertyName, roomName, true);
        for (const email of emails) {
          const adminError = await resendSend([email], adminMail.subject, adminMail.html);
          if (adminError) console.error(`Booking email ${event} admin copy failed: ${adminError}`);
        }
      }
    }
    return error ? { sent: false, error } : { sent: true };
  } catch (error) {
    console.error('sendBookingEmail error:', error);
    return { sent: false, error: error instanceof Error ? error.message : 'Email failed' };
  }
}
