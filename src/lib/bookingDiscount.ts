export interface DiscountableBooking {
  total: number;
  subtotal: number;
  tax: number;
  ownerAmount: number;
  commission: number;
}

/**
 * Preview of an admin discount on confirmation. The database applies the same rule when saving:
 * the final price includes tax, and the discount comes out of the commission, never the owner's amount.
 */
export function priceAfterDiscount(booking: DiscountableBooking, finalPrice: number) {
  const valid = Number.isInteger(finalPrice) && finalPrice >= 1 && finalPrice <= booking.total;
  const subtotal = booking.tax > 0 ? Math.round(finalPrice / 1.18) : finalPrice;
  return {
    valid,
    discount: booking.total - finalPrice,
    subtotal,
    tax: finalPrice - subtotal,
    commission: booking.subtotal > 0 ? subtotal - booking.ownerAmount : booking.commission,
  };
}
