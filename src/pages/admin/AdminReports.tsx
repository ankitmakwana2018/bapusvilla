import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useMutation, useQuery } from '@tanstack/react-query';
import { format, parseISO } from 'date-fns';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Download, Loader2 } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { toast } from 'sonner';
import {
  REPORT_PRESETS, ReportBasis, ReportPreset, downloadCsv, fetchBookingListCsv, fetchBookingReport,
  formatRupees, indiaToday, isIsoDate, presetRange, sharePercent, toCsv,
} from '@/lib/bookingReports';

const STATUS_LABELS: Record<string, string> = { pending: 'Pending', confirmed: 'Confirmed', completed: 'Completed', cancelled: 'Cancelled' };

function ShareBar({ percent }: { percent: number }) {
  return (
    <div className="flex items-center gap-2 min-w-[110px]">
      <div className="h-2 flex-1 rounded-full bg-muted overflow-hidden">
        <div className="h-full bg-primary" style={{ width: `${percent}%` }} />
      </div>
      <span className="text-xs text-muted-foreground w-9 text-right">{percent}%</span>
    </div>
  );
}

function ReportCard({ title, description, onDownload, empty, children }: {
  title: string; description: string; onDownload: () => void; empty: boolean; children: React.ReactNode;
}) {
  return (
    <Card>
      <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-3">
        <div>
          <CardTitle className="font-serif">{title}</CardTitle>
          <CardDescription>{description}</CardDescription>
        </div>
        <Button variant="outline" size="sm" onClick={onDownload} disabled={empty} aria-label={`Download ${title}`}>
          <Download className="w-4 h-4 mr-2" /> Download
        </Button>
      </CardHeader>
      <CardContent>
        {empty ? <p className="text-sm text-muted-foreground py-6 text-center">No bookings in these dates.</p> : <div className="overflow-x-auto">{children}</div>}
      </CardContent>
    </Card>
  );
}

export default function AdminReports() {
  const [params, setParams] = useSearchParams();
  const today = indiaToday();

  const presetParam = params.get('range') as ReportPreset | null;
  const preset: ReportPreset = REPORT_PRESETS.some((p) => p.value === presetParam) ? presetParam! : 'this_year';
  const basis: ReportBasis = params.get('by') === 'checkin' ? 'checkin' : 'booked';
  const fallback = presetRange('this_year', today);
  const range = preset === 'custom'
    ? { from: isIsoDate(params.get('from')) ? params.get('from')! : fallback.from, to: isIsoDate(params.get('to')) ? params.get('to')! : fallback.to }
    : presetRange(preset, today);
  const { from, to } = range;
  const validRange = from <= to;

  const update = (changes: Record<string, string | null>) =>
    setParams((prev) => {
      const next = new URLSearchParams(prev);
      Object.entries(changes).forEach(([k, v]) => (v === null ? next.delete(k) : next.set(k, v)));
      return next;
    }, { replace: true });

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['booking-report', from, to, basis],
    queryFn: () => fetchBookingReport(from, to, basis),
    enabled: validRange,
  });

  const [bookingList, setBookingList] = useState<{ csv: string; count: number } | null>(null);
  useEffect(() => setBookingList(null), [from, to, basis]);
  const prepareList = useMutation({
    mutationFn: () => fetchBookingListCsv(from, to, basis, !!data?.is_admin),
    onSuccess: setBookingList,
    onError: () => toast.error('Could not prepare the booking list. Please try again.'),
  });

  const fileTag = preset === 'all' ? 'all-time' : `${from}_to_${to}`;
  const save = (name: string, headers: string[], rows: (string | number | null)[][]) =>
    downloadCsv(`${name}_${fileTag}.csv`, toCsv(headers, rows));

  const totals = data?.totals;
  const isAdmin = !!data?.is_admin;
  const monthly = useMemo(
    () => (data?.by_month ?? []).map((m) => ({ ...m, label: format(parseISO(`${m.month}-01`), 'MMM yy') })),
    [data],
  );

  const tiles = totals ? [
    { label: 'Bookings', value: totals.bookings.toLocaleString('en-IN'), hint: `${totals.cancelled} cancelled` },
    { label: 'Sales received', value: formatRupees(totals.gross), hint: `${totals.paid_bookings} paid bookings` },
    { label: 'Refunds', value: formatRupees(totals.refunds), hint: 'On cancelled bookings' },
    { label: 'Net revenue', value: formatRupees(totals.net), hint: 'Sales minus refunds' },
    ...(isAdmin ? [{ label: 'Commission earned', value: formatRupees(totals.commission), hint: 'On paid, active bookings' }] : []),
    ...(isAdmin ? [{ label: 'Tax collected', value: formatRupees(totals.tax), hint: 'On paid, active bookings' }] : []),
    { label: 'Awaiting payment', value: formatRupees(totals.unpaid), hint: 'Unpaid, not cancelled' },
    { label: 'Room nights sold', value: totals.room_nights.toLocaleString('en-IN'), hint: 'Excludes cancelled' },
  ] : [];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="heading-section text-foreground">Reports</h1>
        <p className="text-muted-foreground mt-1">Bookings, revenue and best-selling properties and areas</p>
      </div>

      <Card>
        <CardContent className="pt-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
            <div className="space-y-2">
              <Label htmlFor="report-range">Period</Label>
              <Select
                value={preset}
                onValueChange={(v) => update(v === 'custom' ? { range: v, from, to } : { range: v, from: null, to: null })}
              >
                <SelectTrigger id="report-range"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {REPORT_PRESETS.map((p) => <SelectItem key={p.value} value={p.value}>{p.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="report-basis">Count bookings by</Label>
              <Select value={basis} onValueChange={(v) => update({ by: v })}>
                <SelectTrigger id="report-basis"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="booked">Date booked</SelectItem>
                  <SelectItem value="checkin">Check-in date</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {preset === 'custom' && (
              <>
                <div className="space-y-2">
                  <Label htmlFor="report-from">From</Label>
                  <Input id="report-from" type="date" value={from} max={to} onChange={(e) => isIsoDate(e.target.value) && update({ from: e.target.value })} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="report-to">To</Label>
                  <Input id="report-to" type="date" value={to} min={from} onChange={(e) => isIsoDate(e.target.value) && update({ to: e.target.value })} />
                </div>
              </>
            )}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 mt-4">
            <p className="text-sm text-muted-foreground">
              {preset === 'all' ? 'All bookings' : `${format(parseISO(from), 'd MMM yyyy')} – ${format(parseISO(to), 'd MMM yyyy')}`}
              {' · '}{basis === 'checkin' ? 'by check-in date' : 'by date booked'}
            </p>
            {bookingList ? (
              <Button onClick={() => downloadCsv(`booking-list_${fileTag}.csv`, bookingList.csv)}>
                <Download className="w-4 h-4 mr-2" /> Download booking list ({bookingList.count})
              </Button>
            ) : (
              <Button variant="outline" onClick={() => prepareList.mutate()} disabled={!validRange || prepareList.isPending || !totals?.bookings}>
                {prepareList.isPending ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Download className="w-4 h-4 mr-2" />}
                Prepare booking list
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {!validRange ? (
        <p className="text-sm text-destructive">The "From" date must be on or before the "To" date.</p>
      ) : isLoading ? (
        <div className="flex justify-center py-16"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>
      ) : isError || !data || !totals ? (
        <div className="text-center py-16 space-y-3">
          <p className="text-muted-foreground">The report could not be loaded.</p>
          <Button variant="outline" onClick={() => refetch()}>Try again</Button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {tiles.map((t) => (
              <Card key={t.label}>
                <CardContent className="pt-6">
                  <p className="text-sm text-muted-foreground">{t.label}</p>
                  <p className="text-2xl font-serif font-semibold text-foreground mt-1" data-testid={`report-${t.label.toLowerCase().replace(/\s+/g, '-')}`}>{t.value}</p>
                  <p className="text-xs text-muted-foreground mt-1">{t.hint}</p>
                </CardContent>
              </Card>
            ))}
          </div>

          <ReportCard
            title="Revenue by month"
            description="Net revenue (sales minus refunds) for each month"
            empty={monthly.length === 0}
            onDownload={() => save('revenue-by-month', ['Month', 'Bookings', 'Room nights', 'Sales received', 'Refunds', 'Net revenue'],
              data.by_month.map((m) => [m.month, m.bookings, m.room_nights, m.gross, m.refunds, m.net]))}
          >
            <div className="h-[280px] min-w-[480px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthly}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                  <XAxis dataKey="label" className="text-xs" />
                  <YAxis className="text-xs" tickFormatter={(v: number) => (v >= 1000 ? `${Math.round(v / 1000)}k` : String(v))} />
                  <Tooltip
                    formatter={(value: number) => [formatRupees(value), 'Net revenue']}
                    contentStyle={{ backgroundColor: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: '8px' }}
                  />
                  <Bar dataKey="net" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} maxBarSize={56} isAnimationActive={false} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </ReportCard>

          <ReportCard
            title="Sales by property"
            description="Best-selling properties first"
            empty={data.by_property.length === 0}
            onDownload={() => save('sales-by-property',
              ['Property', 'City', 'State', 'Bookings', 'Cancelled', 'Room nights', 'Sales received', 'Refunds', 'Net revenue', ...(isAdmin ? ['Commission'] : []), 'Share of net revenue %'],
              data.by_property.map((p) => [p.name, p.city, p.state, p.bookings, p.cancelled, p.room_nights, p.gross, p.refunds, p.net, ...(isAdmin ? [p.commission] : []), sharePercent(p.net, totals.net)]))}
          >
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>#</TableHead><TableHead>Property</TableHead><TableHead>Area</TableHead>
                  <TableHead className="text-right">Bookings</TableHead><TableHead className="text-right">Cancelled</TableHead>
                  <TableHead className="text-right">Room nights</TableHead><TableHead className="text-right">Net revenue</TableHead>
                  {isAdmin && <TableHead className="text-right">Commission</TableHead>}
                  <TableHead>Share of sales</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.by_property.map((p, i) => (
                  <TableRow key={p.property_id}>
                    <TableCell className="text-muted-foreground">{i + 1}</TableCell>
                    <TableCell className="font-medium">{p.name}</TableCell>
                    <TableCell className="text-muted-foreground">{[p.city, p.state].filter(Boolean).join(', ')}</TableCell>
                    <TableCell className="text-right">{p.bookings}</TableCell>
                    <TableCell className="text-right">{p.cancelled}</TableCell>
                    <TableCell className="text-right">{p.room_nights}</TableCell>
                    <TableCell className="text-right font-medium">{formatRupees(p.net)}</TableCell>
                    {isAdmin && <TableCell className="text-right">{formatRupees(p.commission)}</TableCell>}
                    <TableCell><ShareBar percent={sharePercent(p.net, totals.net)} /></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </ReportCard>

          <ReportCard
            title="Sales by area"
            description="Cities bringing in the most revenue first"
            empty={data.by_area.length === 0}
            onDownload={() => save('sales-by-area',
              ['City', 'State', 'Properties with bookings', 'Bookings', 'Cancelled', 'Room nights', 'Sales received', 'Refunds', 'Net revenue', 'Share of net revenue %'],
              data.by_area.map((a) => [a.city, a.state, a.properties, a.bookings, a.cancelled, a.room_nights, a.gross, a.refunds, a.net, sharePercent(a.net, totals.net)]))}
          >
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>#</TableHead><TableHead>Area</TableHead>
                  <TableHead className="text-right">Properties</TableHead><TableHead className="text-right">Bookings</TableHead>
                  <TableHead className="text-right">Room nights</TableHead><TableHead className="text-right">Net revenue</TableHead>
                  <TableHead>Share of sales</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.by_area.map((a, i) => (
                  <TableRow key={`${a.city}|${a.state}`}>
                    <TableCell className="text-muted-foreground">{i + 1}</TableCell>
                    <TableCell className="font-medium">{[a.city, a.state].filter(Boolean).join(', ')}</TableCell>
                    <TableCell className="text-right">{a.properties}</TableCell>
                    <TableCell className="text-right">{a.bookings}</TableCell>
                    <TableCell className="text-right">{a.room_nights}</TableCell>
                    <TableCell className="text-right font-medium">{formatRupees(a.net)}</TableCell>
                    <TableCell><ShareBar percent={sharePercent(a.net, totals.net)} /></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </ReportCard>

          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
            <ReportCard
              title="Sales by room type"
              description="Which rooms guests book most"
              empty={data.by_room.length === 0}
              onDownload={() => save('sales-by-room', ['Room', 'Property', 'Bookings', 'Room nights', 'Net revenue'],
                data.by_room.map((r) => [r.name, r.property_name, r.bookings, r.room_nights, r.net]))}
            >
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Room</TableHead><TableHead>Property</TableHead>
                    <TableHead className="text-right">Bookings</TableHead><TableHead className="text-right">Room nights</TableHead>
                    <TableHead className="text-right">Net revenue</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.by_room.map((r) => (
                    <TableRow key={r.room_type_id}>
                      <TableCell className="font-medium">{r.name}</TableCell>
                      <TableCell className="text-muted-foreground">{r.property_name}</TableCell>
                      <TableCell className="text-right">{r.bookings}</TableCell>
                      <TableCell className="text-right">{r.room_nights}</TableCell>
                      <TableCell className="text-right font-medium">{formatRupees(r.net)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </ReportCard>

            <ReportCard
              title="Bookings by status"
              description="How many bookings are in each stage"
              empty={data.by_status.length === 0}
              onDownload={() => save('bookings-by-status', ['Status', 'Bookings', 'Booked value', 'Net revenue'],
                data.by_status.map((s) => [STATUS_LABELS[s.status] ?? s.status, s.bookings, s.booked_value, s.net]))}
            >
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Status</TableHead><TableHead className="text-right">Bookings</TableHead>
                    <TableHead className="text-right">Booked value</TableHead><TableHead className="text-right">Net revenue</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.by_status.map((s) => (
                    <TableRow key={s.status}>
                      <TableCell className="font-medium">{STATUS_LABELS[s.status] ?? s.status}</TableCell>
                      <TableCell className="text-right">{s.bookings}</TableCell>
                      <TableCell className="text-right">{formatRupees(s.booked_value)}</TableCell>
                      <TableCell className="text-right font-medium">{formatRupees(s.net)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </ReportCard>
          </div>
        </>
      )}
    </div>
  );
}
