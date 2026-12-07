import Link from 'next/link';
import rows from '../data/visits.json';
import {
  addDays,
  byChannel,
  byDay,
  filterRows,
  formatDay,
  formatNumber,
  pctChange,
  previousPeriod,
  summarise,
  type Row,
} from '../lib/metrics.ts';
import { LineChart } from './components/line-chart.tsx';
import { SavedViews } from './components/saved-views.tsx';

const ALL = rows as Row[];
const LAST_DAY = '2026-12-06';
const RANGES = [7, 30, 90];
const CHANNELS = [...new Set(ALL.map((row) => row.channel))].sort();
const DEVICES = [...new Set(ALL.map((row) => row.device))];

type Params = { range?: string; channel?: string; device?: string };

function hrefFor(current: Params, overrides: Partial<Params>): string {
  const merged = { ...current, ...overrides };
  const query = new URLSearchParams();

  query.set('range', merged.range ?? '30');
  if (merged.channel) query.set('channel', merged.channel);
  if (merged.device) query.set('device', merged.device);

  return `/?${query.toString()}`;
}

function Change({ current, previous }: { current: number; previous: number }) {
  const change = pctChange(current, previous);

  if (change === null) {
    return <span>no earlier data to compare with</span>;
  }

  return (
    <>
      <strong className={change >= 0 ? 'is-good' : 'is-bad'}>
        {change > 0 ? '+' : ''}
        {change}%
      </strong>{' '}
      vs the previous period
    </>
  );
}

export default async function DashboardPage({ searchParams }: { searchParams: Promise<Params> }) {
  const params = await searchParams;
  const range = RANGES.includes(Number(params.range)) ? Number(params.range) : 30;
  const channel = params.channel && CHANNELS.includes(params.channel) ? params.channel : undefined;
  const device = params.device && DEVICES.includes(params.device) ? params.device : undefined;

  const to = LAST_DAY;
  const from = addDays(to, -(range - 1));
  const filters = { from, to, channel, device };

  const current = filterRows(ALL, filters);
  const previousWindow = previousPeriod(from, to);
  const previous = filterRows(ALL, { ...filters, ...previousWindow });

  const totals = summarise(current);
  const previousTotals = summarise(previous);
  const series = byDay(current, from, to);
  const channels = byChannel(current);
  const peak = Math.max(...channels.map((point) => point.sessions), 1);

  const active: Params = { range: String(range), channel, device };
  const queryString = new URLSearchParams({
    range: String(range),
    ...(channel ? { channel } : {}),
    ...(device ? { device } : {}),
  }).toString();

  return (
    <main className="wrap page">
      <div className="page__head">
        <div>
          <h1>Traffic</h1>
          <p>
            {formatDay(from, true)} to {formatDay(to, true)} · {formatNumber(current.length)} rows of daily data
            {channel ? ` · ${channel}` : ''}
            {device ? ` · ${device}` : ''}
          </p>
        </div>
        <div className="filters">
          <span className="filters__label">Range</span>
          <div className="filters__group">
            {RANGES.map((option) => (
              <Link
                key={option}
                href={hrefFor(active, { range: String(option) })}
                className={option === range ? 'filters__link is-active' : 'filters__link'}
                aria-current={option === range ? 'page' : undefined}
              >
                {option} days
              </Link>
            ))}
          </div>
        </div>
      </div>

      <div className="filters__row">
        <span className="filters__label">Channel</span>
        <div className="filters__group">
          <Link href={hrefFor(active, { channel: undefined })} className={!channel ? 'filters__link is-active' : 'filters__link'}>
            All
          </Link>
          {CHANNELS.map((option) => (
            <Link
              key={option}
              href={hrefFor(active, { channel: option })}
              className={option === channel ? 'filters__link is-active' : 'filters__link'}
            >
              {option}
            </Link>
          ))}
        </div>

        <span className="filters__label">Device</span>
        <div className="filters__group">
          <Link href={hrefFor(active, { device: undefined })} className={!device ? 'filters__link is-active' : 'filters__link'}>
            All
          </Link>
          {DEVICES.map((option) => (
            <Link
              key={option}
              href={hrefFor(active, { device: option })}
              className={option === device ? 'filters__link is-active' : 'filters__link'}
            >
              {option}
            </Link>
          ))}
        </div>
      </div>

      <section className="kpis">
        <div className="kpi">
          <p className="kpi__label">Sessions</p>
          <p className="kpi__value">{formatNumber(totals.sessions)}</p>
          <p className="kpi__change">
            <Change current={totals.sessions} previous={previousTotals.sessions} />
          </p>
        </div>
        <div className="kpi">
          <p className="kpi__label">Signups</p>
          <p className="kpi__value">{formatNumber(totals.signups)}</p>
          <p className="kpi__change">
            <Change current={totals.signups} previous={previousTotals.signups} />
          </p>
        </div>
        <div className="kpi">
          <p className="kpi__label">Conversion</p>
          <p className="kpi__value">{totals.conversion}%</p>
          <p className="kpi__change">
            <Change current={totals.conversion} previous={previousTotals.conversion} />
          </p>
        </div>
      </section>

      <div className="grid">
        <section className="panel">
          <div className="panel__head">
            <h2>Sessions per day</h2>
            <span className="panel__note">peak {formatNumber(Math.max(...series.map((point) => point.sessions)))}</span>
          </div>
          <LineChart series={series} />
        </section>

        <section className="panel">
          <div className="panel__head">
            <h2>By channel</h2>
            <span className="panel__note">sessions</span>
          </div>
          <ul className="bars">
            {channels.map((point) => (
              <li key={point.channel}>
                <div className="bar__row">
                  <span className="bar__name">{point.channel}</span>
                  <span className="bar__value">{formatNumber(point.sessions)}</span>
                </div>
                <div className="bar__track">
                  <div className="bar__fill" style={{ width: `${Math.round((point.sessions / peak) * 100)}%` }} />
                </div>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section className="panel" style={{ marginTop: 16 }}>
        <div className="panel__head">
          <h2>Channel detail</h2>
          <span className="panel__note">same window, sorted by sessions</span>
        </div>
        <table className="table">
          <thead>
            <tr>
              <th>Channel</th>
              <th className="num">Sessions</th>
              <th className="num">Signups</th>
              <th className="num">Conversion</th>
            </tr>
          </thead>
          <tbody>
            {channels.map((point) => (
              <tr key={point.channel}>
                <td>{point.channel}</td>
                <td className="num">{formatNumber(point.sessions)}</td>
                <td className="num">{formatNumber(point.signups)}</td>
                <td className="num">
                  {point.sessions === 0 ? '0' : ((point.signups / point.sessions) * 100).toFixed(1)}%
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <SavedViews current={queryString} />
      </section>
    </main>
  );
}
