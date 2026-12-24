// Labelled horizontal bars: used for languages and for the score breakdown.
export default function Bars({ rows }) {
  return (
    <ul className="space-y-4">
      {rows.map((row) => (
        <li key={row.label}>
          <div className="flex items-baseline justify-between gap-4">
            <span className="font-semibold">{row.label}</span>
            <span className="tabular-nums text-muted">{row.value}</span>
          </div>
          <div className="mt-1.5 h-2 rounded-r bg-line/60">
            <div className="h-full rounded-r bg-series-a" style={{ width: `${row.ratio * 100}%` }} />
          </div>
          {row.detail && <p className="mt-1 text-sm text-muted">{row.detail}</p>}
        </li>
      ))}
    </ul>
  );
}
