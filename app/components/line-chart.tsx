import type { DayPoint } from '../../lib/metrics.ts';
import { formatDay, formatNumber } from '../../lib/metrics.ts';

/**
 * A hand-drawn SVG line chart: no charting library, so the whole thing is 60
 * lines you can read and the bundle stays where it was.
 */
export function LineChart({ series }: { series: DayPoint[] }) {
  const width = 720;
  const height = 260;
  const pad = { top: 18, right: 12, bottom: 30, left: 12 };

  const max = Math.max(...series.map((point) => point.sessions), 1);
  const innerWidth = width - pad.left - pad.right;
  const innerHeight = height - pad.top - pad.bottom;

  const x = (index: number) =>
    pad.left + (series.length <= 1 ? innerWidth / 2 : (index / (series.length - 1)) * innerWidth);
  const y = (value: number) => pad.top + (1 - value / max) * innerHeight;

  const line = series.map((point, index) => `${index === 0 ? 'M' : 'L'}${x(index).toFixed(1)},${y(point.sessions).toFixed(1)}`).join(' ');
  const area = `${line} L${x(series.length - 1).toFixed(1)},${(height - pad.bottom).toFixed(1)} L${x(0).toFixed(1)},${(height - pad.bottom).toFixed(1)} Z`;

  const gridValues = [0.25, 0.5, 0.75, 1];
  const middle = series[Math.floor(series.length / 2)];

  return (
    <figure className="chart">
      <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={`Sessions per day, ${series.length} days, peak ${formatNumber(max)}`}>
        {gridValues.map((fraction) => (
          <g key={fraction}>
            <line
              x1={pad.left}
              x2={width - pad.right}
              y1={y(max * fraction)}
              y2={y(max * fraction)}
              className="chart__grid"
            />
            <text x={pad.left + 4} y={y(max * fraction) - 5} className="chart__axis">
              {formatNumber(Math.round(max * fraction))}
            </text>
          </g>
        ))}

        <path d={area} className="chart__area" />
        <path d={line} className="chart__line" />
        <circle cx={x(series.length - 1)} cy={y(series[series.length - 1].sessions)} r={4} className="chart__dot" />
      </svg>

      <figcaption className="chart__caption">
        <span>{formatDay(series[0].date, true)}</span>
        {middle ? <span>{formatDay(middle.date)}</span> : null}
        <span>{formatDay(series[series.length - 1].date, true)}</span>
      </figcaption>
    </figure>
  );
}
