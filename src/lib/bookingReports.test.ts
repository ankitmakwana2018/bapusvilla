import { describe, expect, it } from 'vitest';
import { indiaToday, isIsoDate, presetRange, sharePercent, toCsv } from './bookingReports';

describe('booking reports', () => {
  it('counts today on the India calendar', () => {
    expect(indiaToday(new Date('2026-12-21T18:30:00Z'))).toBe('2026-12-22');
    expect(indiaToday(new Date('2026-12-21T18:29:59Z'))).toBe('2026-12-21');
  });
  it('builds inclusive date ranges for each preset', () => {
    expect(presetRange('this_month', '2026-02-10')).toEqual({ from: '2026-02-01', to: '2026-02-28' });
    expect(presetRange('last_30', '2026-03-01')).toEqual({ from: '2026-01-31', to: '2026-03-01' });
    expect(presetRange('last_90', '2026-12-21')).toEqual({ from: '2026-09-23', to: '2026-12-21' });
    expect(presetRange('this_year', '2026-12-21')).toEqual({ from: '2026-01-01', to: '2026-12-31' });
  });
  it('rejects impossible dates', () => {
    expect(isIsoDate('2026-02-28')).toBe(true);
    expect(isIsoDate('2026-02-30')).toBe(false);
    expect(isIsoDate('21/12/2026')).toBe(false);
    expect(isIsoDate(null)).toBe(false);
  });
  it('works out each share of total sales', () => {
    expect(sharePercent(25000, 100000)).toBe(25);
    expect(sharePercent(1, 3)).toBe(33);
    expect(sharePercent(500, 0)).toBe(0);
  });
  it('writes safe spreadsheet rows', () => {
    expect(toCsv(['Name', 'Net'], [['Villa, "Sea View"', 1200], ['=SUM(A1)', -50], [null, 0]]))
      .toBe('Name,Net\r\n"Villa, ""Sea View""",1200\r\n\'=SUM(A1),-50\r\n,0');
  });
});
