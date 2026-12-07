import { NextResponse, type NextRequest } from 'next/server';
import rows from '../../../data/visits.json';
import {
  addDays,
  byChannel,
  byDay,
  filterRows,
  previousPeriod,
  summarise,
  type Row,
} from '../../../lib/metrics.ts';

const RANGES = [7, 30, 90];
const LAST_DAY = '2026-12-06';

/**
 * The dashboard reads the data directly on the server, and this route exposes
 * the same numbers as JSON: the same functions, so the API and the page cannot
 * disagree.
 */
export function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const requested = Number(params.get('range'));
  const range = RANGES.includes(requested) ? requested : 30;
  const channel = params.get('channel') ?? undefined;
  const device = params.get('device') ?? undefined;

  const to = LAST_DAY;
  const from = addDays(to, -(range - 1));
  const filters = { from, to, channel, device };

  const all = rows as Row[];
  const current = filterRows(all, filters);
  const previousWindow = previousPeriod(from, to);
  const previous = filterRows(all, { ...filters, ...previousWindow });

  return NextResponse.json({
    range,
    filters,
    previousWindow,
    totals: summarise(current),
    previousTotals: summarise(previous),
    series: byDay(current, from, to),
    channels: byChannel(current),
  });
}
