import { describe, expect, it } from 'vitest';
import { indiaDate, validSummaryDate, shouldGenerateSummary, canViewDailySummary } from '../../supabase/functions/admin-booking-summary/rules';

describe('daily booking summary', () => {
  it('allows only active admins, not guests, owners, or inactive admins', () => {
    expect(canViewDailySummary(true, true)).toBe(true);
    expect(canViewDailySummary(false, true)).toBe(false);
    expect(canViewDailySummary(true, false)).toBe(false);
    expect(canViewDailySummary(true)).toBe(false);
  });
  it('uses the India calendar date at the UTC day boundary', () => {
    expect(indiaDate(new Date('2026-12-21T18:30:00Z'))).toBe('2026-12-22');
    expect(indiaDate(new Date('2026-12-21T18:29:59Z'))).toBe('2026-12-21');
  });
  it('accepts past days and rejects future or impossible dates', () => {
    const now = new Date('2026-12-21T17:00:00Z');
    expect(validSummaryDate('2026-12-21', now)).toBe(true);
    expect(validSummaryDate('2026-12-20', now)).toBe(true);
    expect(validSummaryDate('2026-12-22', now)).toBe(false);
    expect(validSummaryDate('2026-02-30', now)).toBe(false);
  });
  it('does not generate AI content for an empty day', () => {
    expect(shouldGenerateSummary(0)).toBe(false);
    expect(shouldGenerateSummary(1)).toBe(true);
  });
  it('never automatically repeats a saved, running, or failed generation', () => {
    for (const status of ['processing', 'completed', 'failed']) expect(shouldGenerateSummary(3, status)).toBe(false);
  });
});
