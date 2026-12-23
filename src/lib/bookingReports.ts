import { supabase } from '@/integrations/supabase/client';

export type ReportBasis = 'booked' | 'checkin';
export type ReportPreset = 'this_month' | 'last_30' | 'last_90' | 'this_year' | 'all' | 'custom';

export const REPORT_PRESETS: { value: ReportPreset; label: string }[] = [
  { value: 'this_month', label: 'This month' },
  { value: 'last_30', label: 'Last 30 days' },
  { value: 'last_90', label: 'Last 90 days' },
  { value: 'this_year', label: 'This year' },
  { value: 'all', label: 'All time' },
  { value: 'custom', label: 'Custom dates' },
];

export interface ReportTotals {
  bookings: number;
  cancelled: number;
  paid_bookings: number;
  room_nights: number;
  gross: number;
  refunds: number;
  net: number;
  tax: number;
  unpaid: number;
  commission: number | null;
}
export interface MonthRow { month: string; bookings: number; room_nights: number; gross: number; refunds: number; net: number }
export interface PropertyRow {
  property_id: string; name: string; city: string; state: string | null;
  bookings: number; cancelled: number; room_nights: number; gross: number; refunds: number; net: number; commission: number | null;
}
export interface AreaRow {
  city: string; state: string; properties: number; bookings: number; cancelled: number;
  room_nights: number; gross: number; refunds: number; net: number;
}
export interface RoomRow { room_type_id: string; name: string; property_name: string; bookings: number; room_nights: number; net: number }
export interface StatusRow { status: string; bookings: number; booked_value: number; net: number }
export interface BookingReport {
  is_admin: boolean;
  totals: ReportTotals;
  by_month: MonthRow[];
  by_property: PropertyRow[];
  by_area: AreaRow[];
  by_room: RoomRow[];
  by_status: StatusRow[];
}

const pad = (n: number) => String(n).padStart(2, '0');
const iso = (y: number, m: number, d: number) => {
  const date = new Date(Date.UTC(y, m, d));
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`;
};

/** Today's calendar date in India, where bookings are counted. */
export function indiaToday(now: Date = new Date()): string {
  return new Date(now.getTime() + 5.5 * 3600 * 1000).toISOString().slice(0, 10);
}

export function isIsoDate(value: string | null | undefined): value is string {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  return iso(y, m - 1, d) === value;
}

/** Date range (inclusive) for a preset. Whole months and years include their future days so upcoming check-ins count. */
export function presetRange(preset: ReportPreset, today: string): { from: string; to: string } {
  const [y, m, d] = today.split('-').map(Number);
  switch (preset) {
    case 'this_month': return { from: iso(y, m - 1, 1), to: iso(y, m, 0) };
    case 'last_30': return { from: iso(y, m - 1, d - 29), to: today };
    case 'last_90': return { from: iso(y, m - 1, d - 89), to: today };
    case 'all': return { from: '2000-01-01', to: '2099-12-31' };
    case 'this_year':
    default: return { from: `${y}-01-01`, to: `${y}-12-31` };
  }
}

export function addDays(date: string, days: number): string {
  const [y, m, d] = date.split('-').map(Number);
  return iso(y, m - 1, d + days);
}

/** Share of a total as a whole percentage; 0 when there is nothing to share. */
export function sharePercent(part: number, total: number): number {
  if (!(total > 0) || !(part > 0)) return 0;
  return Math.round((part / total) * 100);
}

export const formatRupees = (value: number | null | undefined) => `₹${Math.round(Number(value) || 0).toLocaleString('en-IN')}`;

type Cell = string | number | null | undefined;

function csvCell(value: Cell): string {
  if (value === null || value === undefined) return '';
  let text = String(value);
  // Stop spreadsheet apps from running text typed by guests as a formula.
  if (typeof value === 'string' && /^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export function toCsv(headers: string[], rows: Cell[][]): string {
  return [headers, ...rows].map((row) => row.map(csvCell).join(',')).join('\r\n');
}

export function downloadCsv(filename: string, csv: string) {
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

export async function fetchBookingReport(from: string, to: string, basis: ReportBasis): Promise<BookingReport> {
  const { data, error } = await supabase.rpc('booking_report', { _from: from, _to: to, _basis: basis });
  if (error) throw error;
  return data as unknown as BookingReport;
}

const PAGE = 500;

/** Every booking in the range, read page by page, as rows for the booking list file. */
export async function fetchBookingListCsv(from: string, to: string, basis: ReportBasis, includeCommission: boolean): Promise<{ csv: string; count: number }> {
  const rows: Cell[][] = [];
  let offset = 0;
  for (;;) {
    // Admins read full rows; owners read through owner_bookings(), which carries only their base amount.
    let query: any = !includeCommission ? supabase.rpc('owner_bookings') : supabase
      .from('bookings')
      .select('id, created_at, guest_name, guest_email, guest_phone, check_in, check_out, room_count, guests_count, status, payment_status, subtotal_amount, tax_amount, total_amount, owner_amount, discount_amount, commission_amount, refund_amount, refund_status, properties!inner(name, city, state), room_types!inner(name)');
    query = basis === 'checkin'
      ? query.gte('check_in', from).lte('check_in', to)
      : query.gte('created_at', `${from}T00:00:00+05:30`).lt('created_at', `${addDays(to, 1)}T00:00:00+05:30`);
    const { data, error } = await query
      .order('created_at', { ascending: true })
      .order('id', { ascending: true })
      .range(offset, offset + PAGE - 1);
    if (error) throw error;
    const page = data ?? [];
    for (const b of page as any[]) {
      const row: Cell[] = [
        b.id,
        new Date(new Date(b.created_at).getTime() + 5.5 * 3600 * 1000).toISOString().slice(0, 10),
        b.properties?.name ?? b.property_name, b.properties?.city ?? b.property_city, b.properties?.state ?? b.property_state, b.room_types?.name ?? b.room_name,
        b.guest_name, b.guest_email, b.guest_phone,
        b.check_in, b.check_out, b.room_count, b.guests_count,
        b.status, b.payment_status,
      ];
      // Owners get their own base price only; the full price breakdown is for admins.
      if (includeCommission) {
        row.push(Number(b.owner_amount), Number(b.commission_amount), Number(b.discount_amount), Number(b.subtotal_amount), Number(b.tax_amount), Number(b.total_amount),
          b.refund_amount === null ? '' : Number(b.refund_amount), b.refund_status);
      } else {
        row.push(Number(b.owner_amount));
      }
      rows.push(row);
    }
    if (page.length === 0) break;
    offset += page.length;
  }
  const headers = ['Booking ID', 'Booked on', 'Property', 'City', 'State', 'Room', 'Guest', 'Email', 'Phone', 'Check-in', 'Check-out', 'Rooms', 'Guests', 'Status', 'Payment'];
  headers.push(...(includeCommission
    ? ['Owner base price', 'Commission', 'Discount', 'Amount before tax', 'Tax', 'Total', 'Refund', 'Refund status']
    : ['Your price']));
  return { csv: toCsv(headers, rows), count: rows.length };
}
