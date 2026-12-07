/**
 * The maths the dashboard does, kept away from React so it can be tested with
 * `node --test` and used from both the page and the API route.
 */

export type Row = {
  date: string;
  channel: string;
  device: string;
  sessions: number;
  signups: number;
};

export type Filters = {
  from: string;
  to: string;
  channel?: string;
  device?: string;
};

export type Totals = {
  sessions: number;
  signups: number;
  /** Signups per hundred sessions, one decimal. */
  conversion: number;
};

export type DayPoint = { date: string; sessions: number; signups: number };
export type ChannelPoint = { channel: string; sessions: number; signups: number };

export function filterRows(rows: Row[], filters: Filters): Row[] {
  return rows.filter(
    (row) =>
      row.date >= filters.from &&
      row.date <= filters.to &&
      (!filters.channel || row.channel === filters.channel) &&
      (!filters.device || row.device === filters.device),
  );
}

export function summarise(rows: Row[]): Totals {
  const sessions = rows.reduce((total, row) => total + row.sessions, 0);
  const signups = rows.reduce((total, row) => total + row.signups, 0);

  return {
    sessions,
    signups,
    conversion: sessions === 0 ? 0 : Math.round((signups / sessions) * 1000) / 10,
  };
}

/**
 * One point per day in the range, including the days with no rows at all: a
 * chart with gaps in it lies about the shape of the week.
 */
export function byDay(rows: Row[], from: string, to: string): DayPoint[] {
  const points = new Map<string, DayPoint>();

  for (const date of eachDay(from, to)) {
    points.set(date, { date, sessions: 0, signups: 0 });
  }

  for (const row of rows) {
    const point = points.get(row.date);

    if (point) {
      point.sessions += row.sessions;
      point.signups += row.signups;
    }
  }

  return [...points.values()];
}

export function byChannel(rows: Row[]): ChannelPoint[] {
  const totals = new Map<string, ChannelPoint>();

  for (const row of rows) {
    const point = totals.get(row.channel) ?? { channel: row.channel, sessions: 0, signups: 0 };
    point.sessions += row.sessions;
    point.signups += row.signups;
    totals.set(row.channel, point);
  }

  return [...totals.values()].sort((a, b) => b.sessions - a.sessions);
}

/** The window of the same length immediately before `from`, for comparisons. */
export function previousPeriod(from: string, to: string): { from: string; to: string } {
  const days = eachDay(from, to).length;
  const end = addDays(from, -1);

  return { from: addDays(end, -(days - 1)), to: end };
}

/** Percent change, or null when there is no earlier number to compare with. */
export function pctChange(current: number, previous: number): number | null {
  if (previous === 0) {
    return null;
  }

  return Math.round(((current - previous) / previous) * 1000) / 10;
}

export function formatNumber(value: number): string {
  return new Intl.NumberFormat('en-GB').format(value);
}

export function addDays(date: string, days: number): string {
  const parsed = new Date(`${date}T00:00:00Z`);
  parsed.setUTCDate(parsed.getUTCDate() + days);

  return parsed.toISOString().slice(0, 10);
}

export function eachDay(from: string, to: string): string[] {
  const days: string[] = [];
  let cursor = from;

  while (cursor <= to) {
    days.push(cursor);
    cursor = addDays(cursor, 1);
  }

  return days;
}

/** "6 December" or "6 Dec 2026" when the two ends are in different years. */
export function formatDay(date: string, withYear = false): string {
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    year: withYear ? 'numeric' : undefined,
    timeZone: 'UTC',
  }).format(new Date(`${date}T00:00:00Z`));
}
