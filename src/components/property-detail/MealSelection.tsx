import { Checkbox } from '@/components/ui/checkbox';
import { mealLabel, mealNames, type MealOptions } from '@/lib/mealPricing';

export function MealSelection({ options, selected, onChange }: { options: MealOptions; selected: string[]; onChange: (value: string[]) => void }) {
  if (!mealNames.some(meal => options[meal].available)) return null;
  return <fieldset className="space-y-3 border-t border-border pt-4">
    <legend className="font-medium text-foreground">Meals</legend>
    {mealNames.filter(meal => options[meal].available).map(meal => {
      const complimentary = meal === 'breakfast' && options[meal].price === 0;
      return <label key={meal} className="flex items-start gap-3 cursor-pointer text-sm">
        <Checkbox aria-label={mealLabel(meal)} checked={complimentary || selected.includes(meal)} disabled={complimentary}
          onCheckedChange={checked => onChange(checked ? [...selected.filter(value => value !== meal), meal] : selected.filter(value => value !== meal))} />
        <span className="min-w-0"><span className="block font-medium">{mealLabel(meal)}</span>
          <span className="text-muted-foreground">{complimentary ? 'Complimentary breakfast included' : options[meal].price === 0 ? 'Included at no charge' : `₹${options[meal].price.toLocaleString()} / guest / day`}</span>
        </span>
      </label>;
    })}
  </fieldset>;
}