import type { MealOptions } from '@/lib/mealPricing';
import { mealNames } from '@/lib/mealPricing';

/** Price guests see: the owner's price plus the property's commission, in whole rupees. */
export const listedPrice = (ownerPrice: number, commissionPercentage: number) => {
  const price = Number(ownerPrice) || 0;
  const percentage = Number(commissionPercentage) || 0;
  if (percentage <= 0) return price;
  return Math.round((price * (10000 + Math.round(percentage * 100))) / 10000);
};

export const commissionAmount = (ownerPrice: number, commissionPercentage: number) =>
  listedPrice(ownerPrice, commissionPercentage) - (Number(ownerPrice) || 0);

/** Meal prices with commission added; a complimentary (zero-price) meal stays free. */
export const listedMealOptions = (options: MealOptions, commissionPercentage: number): MealOptions =>
  Object.fromEntries(mealNames.map(meal => [
    meal,
    { ...options[meal], price: listedPrice(options[meal].price, commissionPercentage) },
  ])) as MealOptions;
