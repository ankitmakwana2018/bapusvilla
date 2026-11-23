/** The base capacity excludes the single extra bed allowed in each room. */
export const requiredRooms = (guests: number, baseCapacity: number) =>
  Math.max(1, Math.ceil(guests / (baseCapacity + 1)));

export const allocateGuests = (guests: number, baseCapacity: number, roomCount: number) => {
  if (!Number.isInteger(guests) || guests < 1 || !Number.isInteger(roomCount) || roomCount < 1 ||
      baseCapacity < 1 || guests < roomCount || guests > (baseCapacity + 1) * roomCount) return null;
  let remaining = guests;
  return Array.from({ length: roomCount }, (_, i) => {
    const count = Math.ceil(remaining / (roomCount - i));
    remaining -= count;
    return count;
  });
};

export const extraBedTotal = (guests: number, baseCapacity: number, roomCount: number, nightlyPrice: number, nights: number) => {
  if (!allocateGuests(guests, baseCapacity, roomCount)) return 0;
  return Math.max(0, guests - baseCapacity * roomCount) * Number(nightlyPrice) * Math.max(0, nights);
};