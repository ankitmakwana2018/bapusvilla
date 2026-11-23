export const mealNames = ['breakfast', 'lunch', 'dinner'] as const;
export type MealName = typeof mealNames[number];
export type MealOptions = Record<MealName, { available: boolean; price: number }>;
export interface MealLine { meal: MealName; price: number; quantity: number; total: number }
export const mealLabel = (meal: MealName) => meal.charAt(0).toUpperCase() + meal.slice(1);
export function readMealOptions(value: unknown): MealOptions {
  const object = value && typeof value === 'object' ? value as Record<string, unknown> : {};
  return Object.fromEntries(mealNames.map(meal => {
    const raw = object[meal];
    const option = raw && typeof raw === 'object' ? raw as Record<string, unknown> : {};
    return [meal, { available: option.available === true, price: Math.max(0, Number(option.price) || 0) }];
  })) as MealOptions;
}
export function mealLines(options: MealOptions, selected: string[], guests: number, nights: number): MealLine[] {
  return mealNames.filter(meal => options[meal].available &&
    (selected.includes(meal) || (meal === 'breakfast' && options.breakfast.price === 0)))
    .map(meal => ({ meal, price: options[meal].price, quantity: guests * Math.max(0, nights), total: options[meal].price * guests * Math.max(0, nights) }));
}
export function readMealLines(value: unknown): MealLine[] {
  if (!Array.isArray(value)) return [];
  return value.filter((line): line is MealLine => !!line && typeof line === 'object' &&
    mealNames.includes(line.meal) && typeof line.total === 'number' && typeof line.quantity === 'number' && typeof line.price === 'number');
}