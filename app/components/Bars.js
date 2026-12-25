// Labelled horizontal bars: used for languages and for the score breakdown.
// `lead` lights the first row, for lists sorted with the largest on top.
export default function Bars({ rows, lead = false }) {
  return (
    <ul className="space-y-4">
      {rows.map((row, i) => (
        <li key={row.label}>
          <div className="flex items-baseline justify-between gap-4">
            <span className="font-medium">{row.label}</span>
            <span className="tabular-nums text-muted">{row.value}</span>
          </div>
          <div className="mt-2 h-1.5 rounded-full bg-line">
            <div className={`h-full rounded-full ${lead && i === 0 ? 'bg-lit' : 'bg-bar'}`} style={{ width: `${row.ratio * 100}%` }} />
          </div>
          {row.detail && <p className="mt-1 text-sm text-muted">{row.detail}</p>}
        </li>
      ))}
    </ul>
  );
}
