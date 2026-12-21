import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Sparkles, Loader2, RefreshCw } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { useAuth } from '@/contexts/AuthContext';
import { generateDailySummary, indiaDate, loadDailySummary, validSummaryDate } from '@/lib/dailyBookingSummary';

const money = (value: number) => `₹${value.toLocaleString('en-IN')}`;
const time = (value: string) => new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value));

export function DailyBookingSummary() {
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const requestedDate = params.get('summaryDate');
  const date = requestedDate && validSummaryDate(requestedDate) ? requestedDate : indiaDate();
  const [partial, setPartial] = useState('');
  const client = useQueryClient();
  const key = ['daily-booking-summary', user?.id, date];
  const query = useQuery({ queryKey: key, queryFn: () => loadDailySummary(date), retry: false, refetchOnWindowFocus: false, refetchInterval: query => query.state.data?.report?.status === 'processing' ? 4000 : false });
  const mutation = useMutation({
    mutationFn: () => generateDailySummary(date, setPartial), retry: false,
    onMutate: () => setPartial(''),
    onSuccess: result => client.setQueryData(key, result),
    onError: () => { void client.invalidateQueries({ queryKey: key }); },
  });
  const data = query.data, report = data?.report, metrics = data?.metrics;
  const processing = mutation.isPending || report?.status === 'processing';
  return (
    <Card className="border-primary/20" data-testid="daily-booking-summary">
      <CardHeader>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <CardTitle className="font-serif flex items-center gap-2"><Sparkles className="h-5 w-5 text-primary" />Daily Booking Summary</CardTitle>
            <CardDescription className="mt-2">New bookings created on this date across all properties · India time (IST)</CardDescription>
          </div>
          <div className="flex items-center gap-2">
            <Label htmlFor="summary-date" className="sr-only">Summary date</Label>
            <Input id="summary-date" type="date" value={date} max={indiaDate()} disabled={mutation.isPending} onChange={e => {
              if (!validSummaryDate(e.target.value)) return;
              setParams(previous => { previous.set('summaryDate', e.target.value); return previous; });
              setPartial(''); mutation.reset();
            }} className="w-auto" />
            <Button variant="outline" size="icon" aria-label="Reload saved summary" disabled={mutation.isPending || query.isFetching} onClick={() => { mutation.reset(); void query.refetch(); }}><RefreshCw className={`h-4 w-4 ${query.isFetching ? 'animate-spin' : ''}`} /></Button>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-5">
        {query.isLoading && <p className="text-muted-foreground flex items-center gap-2"><Loader2 className="h-4 w-4 animate-spin" />Loading daily bookings…</p>}
        {query.isError && <p role="alert" className="text-destructive">{query.error.message}</p>}
        {metrics && <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 rounded-lg bg-muted/50 p-4">
          {[['New bookings', metrics.booking_count], ['Booked value', money(metrics.booked_value)], ['Paid value', money(metrics.paid_value)], ['Pending requests', metrics.pending_count]].map(([label, value]) => <div key={label}><p className="text-xs text-muted-foreground">{label}</p><p className="text-xl font-semibold mt-1">{value}</p></div>)}
        </div>}
        {metrics?.booking_count === 0 && <p className="text-muted-foreground">No new bookings on this date. No AI generation is needed.</p>}
        {processing && <p role="status" className="text-muted-foreground flex items-center gap-2"><Loader2 className="h-4 w-4 animate-spin" />Generating the daily summary… You can leave this page and check the saved result later.</p>}
        {(partial || report?.summary) && <div className="whitespace-pre-wrap text-sm leading-7">{report?.summary || partial}</div>}
        {report?.status === 'completed' && <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground"><Badge variant="secondary">AI-generated</Badge><span>Snapshot: {time(report.snapshot_at)} IST</span></div>}
        {(mutation.isError || report?.status === 'failed') && <p role="alert" className="text-destructive text-sm">{mutation.isError ? mutation.error.message : report?.failure_message}</p>}
        {metrics && metrics.booking_count > 0 && !report && !mutation.isError && <Button onClick={() => mutation.mutate()} disabled={processing}><Sparkles className="h-4 w-4 mr-2" />Generate AI Summary</Button>}
        {metrics && <p className="text-xs text-muted-foreground">Booked value includes unpaid and cancelled bookings. Paid value is before refunds. One saved AI summary per date; later bookings are not added to an existing snapshot. AI highlights should be checked against bookings.</p>}
      </CardContent>
    </Card>
  );
}
