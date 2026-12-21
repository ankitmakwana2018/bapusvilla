import { z } from 'zod';
import { supabase } from '@/integrations/supabase/client';
export { indiaDate, validSummaryDate } from '../../supabase/functions/admin-booking-summary/rules';

const metricsSchema = z.object({ booking_count: z.number(), property_count: z.number(), pending_count: z.number(), confirmed_count: z.number(), cancelled_count: z.number(), completed_count: z.number(), paid_count: z.number(), booked_value: z.number(), paid_value: z.number(), refund_value: z.number(), top_properties: z.array(z.object({ property_name: z.string(), booking_count: z.number(), booked_value: z.number() })) });
const reportSchema = z.object({ summary_date: z.string(), status: z.enum(['processing', 'completed', 'failed']), summary: z.string().nullable(), metrics: metricsSchema, snapshot_at: z.string(), generated_at: z.string().nullable(), failure_message: z.string().nullable() });
const resultSchema = z.object({ report: reportSchema.nullable(), metrics: metricsSchema });
const eventSchema = z.discriminatedUnion('type', [z.object({ type: z.literal('progress'), message: z.string() }), z.object({ type: z.literal('delta'), text: z.string() }), z.object({ type: z.literal('complete'), report: reportSchema, metrics: metricsSchema }), z.object({ type: z.literal('error'), message: z.string() })]);
export type DailySummaryResult = z.infer<typeof resultSchema>;

export async function loadDailySummary(date: string): Promise<DailySummaryResult> {
  const { data, error } = await supabase.functions.invoke('admin-booking-summary', { body: { date, action: 'load' } });
  if (error) throw new Error('Unable to load the daily summary. Please try again.');
  return resultSchema.parse(data);
}

export async function generateDailySummary(date: string, onText: (text: string) => void): Promise<DailySummaryResult> {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) throw new Error('Please sign in again.');
  const response = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/admin-booking-summary`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}`, apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY }, body: JSON.stringify({ date, action: 'generate' }),
  });
  if (!response.ok) {
    const body = z.object({ error: z.string() }).safeParse(await response.json().catch(() => null));
    throw new Error(body.success ? body.data.error : 'Unable to generate the summary.');
  }
  if (!response.headers.get('content-type')?.includes('text/event-stream')) return resultSchema.parse(await response.json());
  if (!response.body) throw new Error('The summary connection was interrupted. Check the saved summary before trying again.');
  const reader = response.body.getReader(), decoder = new TextDecoder();
  let buffer = '', text = '', result: DailySummaryResult | undefined;
  while (true) {
    const { done, value } = await reader.read();
    buffer += decoder.decode(value, { stream: !done });
    let boundary: number;
    while ((boundary = buffer.indexOf('\n\n')) >= 0) {
      const frame = buffer.slice(0, boundary); buffer = buffer.slice(boundary + 2);
      if (!frame.startsWith('data: ')) continue;
      const event = eventSchema.parse(JSON.parse(frame.slice(6)));
      if (event.type === 'delta') { text += event.text; onText(text); }
      if (event.type === 'complete') result = { report: event.report, metrics: event.metrics };
      if (event.type === 'error') throw new Error(event.message);
    }
    if (done) break;
  }
  if (!result) throw new Error('The connection ended before completion. Check the saved summary; no repeat was started.');
  return result;
}
