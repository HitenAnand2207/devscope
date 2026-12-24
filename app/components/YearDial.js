'use client';
import { useMemo, useState } from 'react';
import { groupWeeks } from '../utils/github';

// One year as a ring: each spoke is a week, running clockwise from the top,
// with Sunday on the inside and Saturday on the outside.
const LEVELS = ['#26336F', '#6B5430', '#A3762B', '#DB9A2A', '#FFCB52'];
const INNER = 96;
const RING = 13.5;
const GAP_DEG = 8;

const point = (r, deg) => {
  const a = ((deg - 90) * Math.PI) / 180;
  return `${(220 + r * Math.cos(a)).toFixed(2)} ${(220 + r * Math.sin(a)).toFixed(2)}`;
};

function cell(r, a0, a1) {
  const R = r + RING - 2;
  return `M${point(r, a0)}A${r} ${r} 0 0 1 ${point(r, a1)}L${point(R, a1)}A${R} ${R} 0 0 0 ${point(R, a0)}Z`;
}

const dateLabel = (iso) => new Date(iso).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', timeZone: 'UTC' });

export default function YearDial({ days, unit = 'contribution', verb = '', caption, total, animate = true }) {
  const [active, setActive] = useState(null);

  const { weeks, months } = useMemo(() => {
    const grouped = groupWeeks(days);
    const step = (360 - GAP_DEG) / grouped.length;
    const sorted = days.map((d) => d.count).filter(Boolean).sort((a, b) => a - b);
    const cut = [0.25, 0.5, 0.75].map((q) => sorted[Math.floor(q * sorted.length)] ?? Infinity);
    const level = (n) => (n === 0 ? 0 : 1 + cut.filter((c) => n > c).length);

    const monthMarks = [];
    const cells = grouped.map((week, w) => {
      const a0 = GAP_DEG / 2 + w * step;
      const month = week[0].date.slice(0, 7);
      if (week[0].date.slice(8) <= '07') {
        monthMarks.push({ key: month, deg: a0, label: new Date(week[0].date).toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' }) });
      }
      return week.map((day) => ({
        ...day,
        fill: LEVELS[level(day.count)],
        d: cell(INNER + new Date(day.date).getUTCDay() * RING, a0, a0 + step - 0.9),
      }));
    });
    return { weeks: cells, months: monthMarks };
  }, [days]);

  const plural = (n) => (n === 1 ? unit : unit.endsWith('y') ? `${unit.slice(0, -1)}ies` : `${unit}s`);
  const shown = active ? active.count : total;

  return (
    <figure className="w-full">
      <div className="relative">
        <svg
          viewBox="0 0 440 440"
          role="img"
          aria-label={`${total.toLocaleString('en-US')} ${plural(total)} ${verb} in the last year, shown day by day.`}
          className="block w-full"
          onPointerLeave={() => setActive(null)}
        >
          {months.map((m) => {
            const [x, y] = point(206, m.deg + 3).split(' ');
            return (
              <text key={m.key} x={x} y={y} textAnchor="middle" dominantBaseline="central" fontSize="12" fontWeight="500" fill="#A9B4DC">
                {m.label}
              </text>
            );
          })}
          {weeks.map((week, w) => (
            <g key={week[0].date} className={animate ? 'dial-week' : undefined} style={{ '--w': w }}>
              {week.map((day) => (
                <path
                  key={day.date}
                  d={day.d}
                  fill={day.fill}
                  stroke={active?.date === day.date ? '#fff' : 'transparent'}
                  strokeWidth="2"
                  onPointerEnter={() => setActive(day)}
                  onPointerDown={() => setActive(day)}
                />
              ))}
            </g>
          ))}
        </svg>
        <div className="pointer-events-none absolute inset-0 grid place-items-center">
          <div className="w-[38%] text-center">
            <div className="font-display text-3xl font-extrabold tabular-nums leading-none text-star sm:text-4xl">{shown.toLocaleString('en-US')}</div>
            <div className="mt-1 text-sm leading-tight text-sky-muted">
              {plural(shown)}
              <br />
              {verb} {active ? dateLabel(active.date) : 'in the last year'}
            </div>
          </div>
        </div>
      </div>
      {caption && <figcaption className="mt-3 text-center text-sm text-sky-muted">{caption}</figcaption>}
    </figure>
  );
}
