/**
 * Writes data/visits.json: 120 days of daily traffic for a fictional shop,
 * split by channel and device. Deterministic, so the file in the repo and the
 * file you regenerate are the same, and nothing here is real traffic.
 */
import { writeFileSync } from 'node:fs';

let seed = 20260908;
function random() {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296;
}

const channels = [
  { name: 'Organic search', base: 420, growth: 0.6, conversion: 0.021 },
  { name: 'Direct', base: 260, growth: 0.1, conversion: 0.034 },
  { name: 'Paid social', base: 180, growth: 1.2, conversion: 0.012 },
  { name: 'Email', base: 90, growth: 0.3, conversion: 0.048 },
];

const devices = [
  { name: 'Desktop', share: 0.52, conversion: 1.35 },
  { name: 'Mobile', share: 0.44, conversion: 0.72 },
  { name: 'Tablet', share: 0.04, conversion: 0.95 },
];

// 210 days, so a 90 day window always has a full 90 day window before it to
// compare against. A comparison against a half-empty window reads as growth.
const DAYS = 210;
const end = new Date(Date.UTC(2026, 11, 6)); // 6 December 2026, the last day in the file
const rows = [];

for (let day = DAYS - 1; day >= 0; day -= 1) {
  const date = new Date(end.getTime() - day * 86400000);
  const iso = date.toISOString().slice(0, 10);
  const index = DAYS - 1 - day;
  const weekday = date.getUTCDay();
  // Weekends are quieter, and there is a small weekly wave on top of the trend.
  const weekend = weekday === 0 || weekday === 6 ? 0.62 : 1;
  const wave = 1 + 0.08 * Math.sin(index / 4.5);

  for (const channel of channels) {
    const trend = 1 + (channel.growth * index) / DAYS;
    for (const device of devices) {
      const noise = 0.88 + random() * 0.24;
      const sessions = Math.round(channel.base * channel.growth * 1.6 * device.share * trend * weekend * wave * noise);
      const rate = channel.conversion * device.conversion * (0.9 + random() * 0.2);
      const signups = Math.round(sessions * rate);

      rows.push({ date: iso, channel: channel.name, device: device.name, sessions, signups });
    }
  }
}

writeFileSync(new URL('../data/visits.json', import.meta.url), `${JSON.stringify(rows, null, 0)}\n`);
console.log(`wrote data/visits.json: ${rows.length} rows, ${DAYS} days`);
