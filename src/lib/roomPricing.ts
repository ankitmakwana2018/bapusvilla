import { format, addDays } from 'date-fns';
import { supabase } from '@/integrations/supabase/client';

export interface PriceRule { room_type_id: string; start_date: string; end_date: string; price: number }

/** Price for one night (yyyy-MM-dd); date-wise rule wins over base price, inclusive range. */
export const priceForNight = (roomId: string, basePrice: number, night: string, rules: PriceRule[]) => {
  const rule = rules.find(r => r.room_type_id === roomId && r.start_date <= night && night <= r.end_date);
  return rule ? Number(rule.price) : Number(basePrice);
};

/** Total for nights from checkIn up to (not including) checkOut. */
export const stayTotal = (roomId: string, basePrice: number, checkIn: string, checkOut: string, rules: PriceRule[]) => {
  if (!checkIn || !checkOut) return 0;
  let total = 0;
  for (let d = new Date(checkIn + 'T00:00:00'); format(d, 'yyyy-MM-dd') < checkOut; d = addDays(d, 1)) {
    total += priceForNight(roomId, basePrice, format(d, 'yyyy-MM-dd'), rules);
  }
  return total;
};

type DateRate = { start_date: string; end_date: string; price: number; label: string | null };
const rateKey = (r: DateRate) => `${r.start_date}|${r.end_date}|${Number(r.price)}|${r.label ?? ''}`;

/** True when both lists hold the same date-wise rates, in any order. */
export const sameDateRates = (a: DateRate[], b: DateRate[]) =>
  a.length === b.length && a.map(rateKey).sort().join('\n') === b.map(rateKey).sort().join('\n');

export const saveRoomPricing = async (
  roomId: string,
  pricing: { startDate: Date | string; endDate: Date | string; price: number; label: string }[] = [],
) => {
  const next = pricing.map(p => ({
    room_type_id: roomId,
    start_date: format(new Date(p.startDate), 'yyyy-MM-dd'),
    end_date: format(new Date(p.endDate), 'yyyy-MM-dd'),
    price: p.price,
    label: p.label,
  }));
  // Unchanged rates are left alone: an owner's price change sends a live listing back for admin review.
  const { data: current, error: readError } = await supabase.from('room_pricing')
    .select('start_date, end_date, price, label').eq('room_type_id', roomId);
  if (readError) throw readError;
  if (sameDateRates(current ?? [], next)) return;
  const { error: deleteError } = await supabase.from('room_pricing').delete().eq('room_type_id', roomId);
  if (deleteError) throw deleteError;
  if (!next.length) return;
  const { error } = await supabase.from('room_pricing').insert(next);
  if (error) throw error;
};
