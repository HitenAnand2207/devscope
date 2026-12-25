import { calcMonths } from '../utils/github';

const name = (key, month) => new Date(`${key}-01`).toLocaleDateString('en-US', { month, timeZone: 'UTC' });

export default function MonthBars({ days, unit }) {
  const months = calcMonths(days);
  const max = Math.max(1, ...months.map((m) => m.total));
  const peak = months.findIndex((m) => m.total === max);

  return (
    <div>
      <div className="flex h-56 items-end gap-[2px] border-b border-line sm:gap-2" aria-hidden="true">
        {months.map((m, i) => (
          <div key={m.key} className="group relative flex h-full flex-1 flex-col justify-end">
            <span className={`mb-1 text-center text-sm font-medium tabular-nums ${i === peak ? '' : 'opacity-0 group-hover:opacity-100'}`}>
              {m.total.toLocaleString('en-US')}
            </span>
            <div
              className={`mx-auto w-full max-w-[32px] rounded-t ${i === peak ? 'bg-lit' : 'bg-bar transition-colors group-hover:bg-muted'}`}
              style={{ height: `${(m.total / max) * 82}%`, minHeight: m.total ? 3 : 0 }}
            />
          </div>
        ))}
      </div>
      <div className="mt-2 flex gap-[2px] text-center text-sm text-muted sm:gap-2" aria-hidden="true">
        {months.map((m) => (
          <span key={m.key} className="flex-1">
            <span className="sm:hidden">{name(m.key, 'narrow')}</span>
            <span className="hidden sm:inline">{name(m.key, 'short')}</span>
          </span>
        ))}
      </div>
      <details className="mt-4 text-[15px]">
        <summary className="cursor-pointer text-muted hover:text-ink">Show as a table</summary>
        <table className="mt-3 w-full max-w-xs">
          <thead><tr className="text-left"><th className="py-1 font-medium">Month</th><th className="py-1 text-right font-medium">{unit}</th></tr></thead>
          <tbody>
            {months.map((m) => (
              <tr key={m.key} className="border-t border-line">
                <td className="py-1.5">{name(m.key, 'long')} {m.key.slice(0, 4)}</td>
                <td className="py-1.5 text-right tabular-nums">{m.total.toLocaleString('en-US')}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </div>
  );
}
