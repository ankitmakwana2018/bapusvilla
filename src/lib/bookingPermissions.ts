/** Owner confirmation changes booking status only, never prices or payment status. */
export function bookingConfirmationArgs(
  bookingId: string,
  isAdmin: boolean,
  finalPrice?: number,
  discountReason?: string,
) {
  return {
    _booking_id: bookingId,
    ...(isAdmin && finalPrice !== undefined
      ? { _final_price: finalPrice, _discount_reason: discountReason || null }
      : {}),
  };
}

export const canRecordBookingPayment = (isAdmin: boolean) => isAdmin;