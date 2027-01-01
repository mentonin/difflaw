import { describe, expect, it } from 'vitest';
import { compareCalendarDates, formatCalendarDate, parseIsoDateOnly } from '../src/index.js';

describe('adapter-contract calendar date helpers', () => {
  it('parses, formats, and orders ISO date-only values', () => {
    const date = parseIsoDateOnly('2026-01-20');
    expect(date).toEqual({ kind: 'date', year: 2026, month: 1, day: 20 });
    expect(formatCalendarDate(date)).toBe('2026-01-20');
    expect(() => parseIsoDateOnly('20/01/2026')).toThrow(/ISO date-only/);
    expect(compareCalendarDates(date, parseIsoDateOnly('2026-01-20'))).toBe(0);
    expect(compareCalendarDates(date, parseIsoDateOnly('2026-01-19'))).toBeGreaterThan(0);
    expect(
      compareCalendarDates(parseIsoDateOnly('2025-12-31'), parseIsoDateOnly('2026-01-01')),
    ).toBeLessThan(0);
  });
});
