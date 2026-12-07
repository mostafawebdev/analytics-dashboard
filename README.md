# Analytics dashboard

A traffic dashboard over a small local metrics API: one line chart, one bar breakdown, a channel table, filters that live in the URL, and saved views you can name and come back to.

Built for the question a small team actually asks ("what changed this month, and where?"), with no charting library, no UI kit and no analytics vendor: the data is a JSON file in the repo, the API is a Next.js route handler, and the charts are SVG.

![The dashboard](docs/screenshots/dashboard.png)

## What it does

- **Filters in the URL.** `/ ?range=90&channel=Email` is a real address: every view is linkable, shareable and rendered on the server, so the back button works and nothing flashes on load.
- **Comparisons that mean something.** Each KPI compares the window with the window of the same length immediately before it, and says so when there is no earlier data instead of dividing by zero.
- **Saved views.** Name the current filters and the view comes back as a chip, stored in the browser. No account, no server round trip.
- **A JSON API with the same numbers.** `GET /api/metrics?range=7&channel=Email` returns the totals, the previous period, the daily series and the channel breakdown, computed by the same functions the page uses.
- **Charts you can read in a diff.** The line chart is a hand-written SVG path with grid lines and axis labels; the channel breakdown is a bar list. No 200 KB charting bundle.
- **Days with no data still appear.** The series is built from the date range, not from the rows, so a quiet day is a zero rather than a missing point that shifts the shape of the week.
- **Bad input does not crash it.** `?range=abc` and `?range=1000` fall back to 30 days; an unknown channel is ignored.

| A filtered view, saved | The API |
| --- | --- |
| ![Saved view](docs/screenshots/saved-view.png) | `GET /api/metrics?range=7&channel=Email` |

## Stack

| Layer | Choice |
| --- | --- |
| Framework | Next.js 15, App Router, React 19, TypeScript |
| Charts | Hand-written SVG and CSS, no charting library |
| Data | `data/visits.json`: 210 days × 4 channels × 3 devices, generated |
| API | `app/api/metrics/route.ts`, the same functions as the page |
| Tests | `node --test`, 8 tests over the maths |
| Styling | One stylesheet, no Tailwind, no CSS-in-JS |

## Requirements

- Node 20 or newer

## Run it locally

```bash
npm install
npm run dev
```

Open <http://localhost:3000>. Regenerate the data (deterministic, same numbers every time) with:

```bash
npm run data
```

## The API

```
GET /api/metrics?range=30&channel=Email&device=Mobile
```

| Parameter | Values | Default |
| --- | --- | --- |
| `range` | `7`, `30`, `90` | `30` |
| `channel` | `Direct`, `Email`, `Organic search`, `Paid social` | all |
| `device` | `Desktop`, `Mobile`, `Tablet` | all |

```json
{
  "range": 7,
  "filters": { "from": "2026-11-30", "to": "2026-12-06", "channel": "Email" },
  "previousWindow": { "from": "2026-11-23", "to": "2026-11-29" },
  "totals": { "sessions": 352, "signups": 19, "conversion": 5.4 },
  "previousTotals": { "sessions": 319, "signups": 17, "conversion": 5.3 },
  "series": [{ "date": "2026-11-30", "sessions": 48, "signups": 3 }],
  "channels": [{ "channel": "Email", "sessions": 352, "signups": 19 }]
}
```

## How it is built

```
app/
  page.tsx                   the dashboard: filters from searchParams, all figures server-rendered
  components/line-chart.tsx  the SVG chart
  components/saved-views.tsx the saved views (the only client component)
  api/metrics/route.ts       the same numbers as JSON
  globals.css                the whole stylesheet
lib/metrics.ts               filtering, totals, series, previous window, formatting
scripts/generate-data.mjs    writes data/visits.json, deterministically
tests/metrics.test.ts        8 tests over lib/metrics.ts
```

A few decisions worth knowing about:

- **The maths is separate from React.** `lib/metrics.ts` has no imports and no JSX, so the interesting parts are tested with `node --test` in about 100 ms, and the API route and the page share exactly one implementation. A dashboard that computes its numbers twice will eventually show two different numbers.
- **The series is built from the range, not from the rows.** `byDay()` walks every date in the window and fills zeros, so a day with no traffic is a point at zero. Building it from the rows is shorter and wrong: the line would silently close the gap and the weekly shape would be a lie.
- **Filters are links, not inputs.** The range, channel and device controls are anchors with the query string baked in, so the whole dashboard is a server component, the URL is the state, and a view can be pasted into a chat. The only client-side component is the saved views box, because `localStorage` is client-only.
- **The comparison window is the same length, immediately before.** `previousPeriod()` takes the number of days in the window and walks back, so 30 days is compared with the 30 days before it, across month and year boundaries. That is also why the dataset is 210 days: a 90 day view needs a full 90 days behind it, or the "growth" is an artefact of the data starting.
- **Percent change returns `null` rather than infinity.** When the earlier number is zero, the card says there is nothing to compare with. `Infinity%` is not a finding.
- **Invalid parameters fall back instead of erroring.** `?range=abc`, `?range=1000` and an unknown channel all render the default view. A dashboard that 500s on a mistyped URL is a dashboard someone stops sharing.
- **Saved views are a browser bookmark with a name.** No account system, no server table, no migration. The limit (six views, per browser) is in the code and in the README, not hidden.
- **No charting library.** One line chart and one bar list do not justify 200 KB of JavaScript and a theming API. The SVG is 60 lines and the grid lines are a loop.

## Tests

```bash
npm test
```

```text
> analytics-dashboard@1.0.0 test
> node --experimental-strip-types --test tests/*.test.ts

TAP version 13
# (node:7617) [MODULE_TYPELESS_PACKAGE_JSON] Warning: Module type of file:///home/sandbox/work/repos/analytics-dashboard/tests/metrics.test.ts is not specified and it doesn't parse as CommonJS.
# Reparsing as ES module because module syntax was detected. This incurs a performance overhead.
# To eliminate this warning, add "type": "module" to /home/sandbox/work/repos/analytics-dashboard/package.json.
# (Use `node --trace-warnings ...` to show where the warning was created)
# Subtest: rows are filtered by date, channel and device together
ok 1 - rows are filtered by date, channel and device together
  ---
  duration_ms: 1.463285
  type: 'test'
  ...
# Subtest: totals add up and conversion is a percentage with one decimal
ok 2 - totals add up and conversion is a percentage with one decimal
  ---
  duration_ms: 0.534207
  type: 'test'
  ...
# Subtest: a day with no rows still appears in the series
ok 3 - a day with no rows still appears in the series
  ---
  duration_ms: 0.483298
  type: 'test'
  ...
# Subtest: channels are grouped and sorted by sessions
ok 4 - channels are grouped and sorted by sessions
  ---
  duration_ms: 0.198807
  type: 'test'
  ...
# Subtest: the previous period is the same length and ends the day before
ok 5 - the previous period is the same length and ends the day before
  ---
  duration_ms: 0.195936
  type: 'test'
  ...
# Subtest: month and year boundaries are handled
ok 6 - month and year boundaries are handled
  ---
  duration_ms: 0.081249
  type: 'test'
  ...
# Subtest: percent change has no answer when the earlier number is zero
ok 7 - percent change has no answer when the earlier number is zero
  ---
  duration_ms: 0.116963
  type: 'test'
  ...
# Subtest: numbers are formatted for reading
ok 8 - numbers are formatted for reading
  ---
  duration_ms: 8.828273
  type: 'test'
  ...
1..8
# tests 8
# suites 0
# pass 8
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 116.125131
```

## Build

```bash
npm run build
```

```text
Route (app)                                 Size  First Load JS
┌ ƒ /                                    4.04 kB         107 kB
├ ○ /_not-found                            994 B         104 kB
└ ƒ /api/metrics                           122 B         103 kB
+ First Load JS shared by all             103 kB
  ├ chunks/255-73938ce8a8eac1ad.js       46.6 kB
  ├ chunks/4bd1b696-c023c6e3521b1417.js  54.2 kB
  └ other shared chunks (total)           1.9 kB


○  (Static)   prerendered as static content
ƒ  (Dynamic)  server-rendered on demand
```

## Checks I ran

- `npm test`: 8 tests pass.
- `npm run build` completes; `/` and `/api/metrics` are rendered on demand.
- `curl /api/metrics?range=7&channel=Email` returns `sessions: 352`, `signups: 19`, `conversion: 5.4`, seven daily points and one channel, with the previous window `2026-11-23` to `2026-11-29`.
- `/`, `/?range=90`, `/?range=7&channel=Email`, `/?range=abc` and `/api/metrics?range=1000` all return 200; the last two fall back to 30 days.
- In the browser: the range, channel and device chips keep the other filters when clicked, the chart and the table agree on the numbers, and a saved view comes back as a chip with an × to forget it.

## Limits

- **The data is generated, not real.** `scripts/generate-data.mjs` writes 210 days of traffic for a fictional shop from a seeded pseudo-random generator, so the file is reproducible and nothing here comes from a real site.
- **Everything is in memory.** The page imports the JSON file at build time and filters it in JavaScript. At 2,520 rows that is instant; at two million rows it would need a database and real aggregation.
- **Saved views are per browser.** They live in `localStorage`, so they do not follow you to another machine, and clearing site data loses them.
- **There is no date picker.** Three fixed ranges, because a free date range needs a date component and validation that this demo does not need to prove anything with.
- **No authentication.** The API is open, which is fine for generated data and would not be for anything else.
- **The last day is fixed** at 2026-12-06 rather than "today", so the screenshots and the numbers in this README stay true whenever you open it.

## License

MIT. See [LICENSE](LICENSE).

Built by [Mostafa Ahmed](https://mostafaweb.info).
