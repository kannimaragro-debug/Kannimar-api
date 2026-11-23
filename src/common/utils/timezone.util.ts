/**
 * Timezone utilities for Asia/Kolkata calendar reporting boundaries.
 */

export interface MonthBoundaries {
  startOfCurrentMonthUtc: Date;
  startOfNextMonthUtc: Date;
}

/**
 * Calculates start and end of current month in Asia/Kolkata timezone,
 * returned as UTC Date objects for database queries.
 */
export function getKolkataMonthBoundaries(referenceDate: Date = new Date()): MonthBoundaries {
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: 'numeric',
  });
  const parts = formatter.formatToParts(referenceDate);
  const year = parseInt(parts.find((p) => p.type === 'year')!.value, 10);
  const month = parseInt(parts.find((p) => p.type === 'month')!.value, 10); // 1-12

  const monthStr = month < 10 ? `0${month}` : `${month}`;
  const startOfCurrentMonthUtc = new Date(`${year}-${monthStr}-01T00:00:00+05:30`);

  const nextMonth = month === 12 ? 1 : month + 1;
  const nextYear = month === 12 ? year + 1 : year;
  const nextMonthStr = nextMonth < 10 ? `0${nextMonth}` : `${nextMonth}`;
  const startOfNextMonthUtc = new Date(`${nextYear}-${nextMonthStr}-01T00:00:00+05:30`);

  return { startOfCurrentMonthUtc, startOfNextMonthUtc };
}

