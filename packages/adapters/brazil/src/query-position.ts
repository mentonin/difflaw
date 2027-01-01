import {
  createAssumption,
  createInstant,
  createQueryPosition,
  type CalendarDate,
  type QueryPosition,
} from '@difflaw/core';
import { formatCalendarDate, type ExpandedQueryPosition } from '@difflaw/adapter-contract';
import {
  BRAZIL_ADAPTER_ID,
  BRAZIL_ADAPTER_VERSION,
  BRAZIL_TIME_ZONE,
  DATE_ONLY_BOUNDARY_RULE_ID,
} from './constants.js';

function isLeapYear(year: number): boolean {
  return year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
}

function daysInMonth(year: number, month: number): number {
  const lengths = [31, isLeapYear(year) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  return lengths[month - 1] ?? 0;
}

export function validateBrazilianCalendarDate(date: CalendarDate): void {
  if (date.day > daysInMonth(date.year, date.month)) {
    throw new Error(`Invalid Gregorian calendar date: ${formatCalendarDate(date)}`);
  }
}

function saoPauloOffsetAtNoon(date: CalendarDate): string {
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone: BRAZIL_TIME_ZONE,
    timeZoneName: 'longOffset',
  });
  const parts = formatter.formatToParts(
    new Date(Date.UTC(date.year, date.month - 1, date.day, 12)),
  );
  const offset = parts.find((part) => part.type === 'timeZoneName')?.value ?? 'GMT-03:00';
  const match = /^GMT([+-])(\d{2}):(\d{2})$/.exec(offset);
  if (!match) {
    throw new Error(`Could not resolve ${BRAZIL_TIME_ZONE} offset: ${offset}`);
  }
  return `${match[1] === '+' ? '+' : '-'}${match[2]}:${match[3]}`;
}

export function expandBrazilianQueryPosition(queryPosition: QueryPosition): ExpandedQueryPosition {
  const legalTime = queryPosition.legalTime;
  if (legalTime.kind !== 'date') {
    return { expanded: queryPosition, assumptions: [] };
  }

  validateBrazilianCalendarDate(legalTime);
  const dateText = formatCalendarDate(legalTime);
  const offset = saoPauloOffsetAtNoon(legalTime);
  const expandedTime = createInstant(`${dateText}T00:00:00${offset}`);
  return {
    expanded: createQueryPosition({ legalTime: expandedTime, context: queryPosition.context }),
    assumptions: [
      createAssumption({
        ruleId: DATE_ONLY_BOUNDARY_RULE_ID,
        adapterId: BRAZIL_ADAPTER_ID,
        adapterVersion: BRAZIL_ADAPTER_VERSION,
        description: `Date-only Query position ${dateText} interpreted in ${BRAZIL_TIME_ZONE} as the start of that day.`,
      }),
    ],
  };
}
