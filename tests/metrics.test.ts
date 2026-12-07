import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  addDays,
  byChannel,
  byDay,
  eachDay,
  filterRows,
  formatNumber,
  pctChange,
  previousPeriod,
  summarise,
  type Row,
} from '../lib/metrics.ts';

const rows: Row[] = [
  { date: '2026-12-01', channel: 'Direct', device: 'Desktop', sessions: 100, signups: 4 },
  { date: '2026-12-01', channel: 'Email', device: 'Mobile', sessions: 50, signups: 3 },
  { date: '2026-12-03', channel: 'Direct', device: 'Mobile', sessions: 200, signups: 5 },
];

test('rows are filtered by date, channel and device together', () => {
  const window = { from: '2026-12-01', to: '2026-12-03' };

  assert.equal(filterRows(rows, window).length, 3);
  assert.equal(filterRows(rows, { ...window, channel: 'Direct' }).length, 2);
  assert.equal(filterRows(rows, { ...window, channel: 'Direct', device: 'Mobile' }).length, 1);
  assert.equal(filterRows(rows, { from: '2026-12-02', to: '2026-12-02' }).length, 0);
});

test('totals add up and conversion is a percentage with one decimal', () => {
  assert.deepEqual(summarise(rows), { sessions: 350, signups: 12, conversion: 3.4 });
  assert.deepEqual(summarise([]), { sessions: 0, signups: 0, conversion: 0 });
});

test('a day with no rows still appears in the series', () => {
  const series = byDay(rows, '2026-12-01', '2026-12-03');

  assert.deepEqual(series.map((point) => point.date), ['2026-12-01', '2026-12-02', '2026-12-03']);
  assert.deepEqual(series[1], { date: '2026-12-02', sessions: 0, signups: 0 });
  assert.deepEqual(series[2], { date: '2026-12-03', sessions: 200, signups: 5 });
});

test('channels are grouped and sorted by sessions', () => {
  assert.deepEqual(byChannel(rows), [
    { channel: 'Direct', sessions: 300, signups: 9 },
    { channel: 'Email', sessions: 50, signups: 3 },
  ]);
});

test('the previous period is the same length and ends the day before', () => {
  assert.deepEqual(previousPeriod('2026-12-02', '2026-12-06'), { from: '2026-11-27', to: '2026-12-01' });
  assert.equal(eachDay('2026-11-27', '2026-12-01').length, 5);
  assert.deepEqual(previousPeriod('2026-12-06', '2026-12-06'), { from: '2026-12-05', to: '2026-12-05' });
});

test('month and year boundaries are handled', () => {
  assert.equal(addDays('2026-02-28', 1), '2026-03-01');
  assert.equal(addDays('2026-01-01', -1), '2025-12-31');
  assert.equal(addDays('2024-02-28', 1), '2024-02-29');
});

test('percent change has no answer when the earlier number is zero', () => {
  assert.equal(pctChange(120, 100), 20);
  assert.equal(pctChange(80, 100), -20);
  assert.equal(pctChange(5, 0), null);
});

test('numbers are formatted for reading', () => {
  assert.equal(formatNumber(12480), '12,480');
  assert.equal(formatNumber(7), '7');
});
