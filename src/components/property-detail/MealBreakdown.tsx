import { mealLabel, readMealLines } from '@/lib/mealPricing';

export function MealBreakdown({ value }: { value: unknown }) {
  const lines = readMealLines(value);
  if (!lines.length) return null;
  return <div className="space-y-2 text-sm" aria-label="Included meals">
    {lines.map(line => <div key={line.meal} className="flex justify-between gap-3">
      <span className="text-muted-foreground">{mealLabel(line.meal)}{line.price > 0 ? ` (₹${line.price.toLocaleString()} × ${line.quantity})` : ' included'}</span>
      <span className="shrink-0">{line.total === 0 ? 'Complimentary' : `₹${line.total.toLocaleString()}`}</span>
    </div>)}
  </div>;
}