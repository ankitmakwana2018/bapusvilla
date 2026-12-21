export function indiaDate(now = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
}
export function validSummaryDate(day: string, now = new Date()): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(day) && !Number.isNaN(Date.parse(`${day}T00:00:00Z`)) && new Date(`${day}T00:00:00Z`).toISOString().slice(0, 10) === day && day <= indiaDate(now);
}
export function shouldGenerateSummary(bookingCount: number, existingStatus?: string): boolean {
  return bookingCount > 0 && !existingStatus;
}
export function canViewDailySummary(hasAdminRole: boolean, isActive?: boolean): boolean {
  return hasAdminRole && isActive === true;
}
