/** Daily counts as bars, with the earlier period as faint bars behind. Server-rendered. */
export function CountBars({
  current,
  previous,
  label,
}: {
  current: { date: string; count: number }[];
  previous: { date: string; count: number }[];
  /** What is counted, for screen readers ("new stores"). */
  label: string;
}) {
  const max = Math.max(1, ...current.map((d) => d.count), ...previous.map((d) => d.count));
  const top = max <= 4 ? max : Math.ceil(max / 4) * 4;
  const fmt = (iso: string) =>
    new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' }).format(
      new Date(`${iso}T00:00:00Z`),
    );
  const labelEvery = Math.max(1, Math.ceil(current.length / 6));
  return (
    <figure className="min-w-0">
      <div className="flex gap-3">
        <div
          aria-hidden
          className="relative h-44 w-6 shrink-0 text-right text-[11px] text-slate-500 tabular-nums"
        >
          <span className="absolute top-0 right-0 -translate-y-1/2 leading-none">{top}</span>
          <span className="absolute right-0 bottom-0 translate-y-1/2 leading-none">0</span>
        </div>
        <div aria-hidden className="relative h-44 min-w-0 flex-1">
          <div className="absolute inset-x-0 top-0 border-t border-dashed border-slate-100" />
          <div className="absolute inset-x-0 top-1/2 border-t border-dashed border-slate-100" />
          <div className="absolute inset-x-0 bottom-0 border-t border-slate-200" />
          <div className="absolute inset-0 flex items-end gap-[3px]">
            {current.map((d, i) => {
              const prev = previous[i]?.count ?? 0;
              return (
                <div
                  key={d.date}
                  className="group relative flex h-full flex-1 items-end"
                  title={`${fmt(d.date)}: ${d.count} (earlier period: ${prev})`}
                >
                  <div
                    className="absolute inset-x-0 bottom-0 rounded-t-sm"
                    style={{
                      height: `${(prev / top) * 100}%`,
                      background: 'color-mix(in srgb, var(--chart-previous) 22%, transparent)',
                    }}
                  />
                  <div
                    className="relative w-full rounded-t-sm transition-opacity group-hover:opacity-80"
                    style={{
                      height: `${(d.count / top) * 100}%`,
                      minHeight: d.count > 0 ? 3 : 0,
                      background: 'var(--chart-current)',
                    }}
                  />
                </div>
              );
            })}
          </div>
        </div>
      </div>
      <div aria-hidden className="mt-2 ml-9 flex text-[11px] text-slate-500">
        {current.map((d, i) => (
          <span key={d.date} className="flex-1 text-center whitespace-nowrap">
            {i % labelEvery === 0 ? fmt(d.date) : ''}
          </span>
        ))}
      </div>
      <figcaption className="mt-3 flex items-center gap-4 text-xs text-slate-500">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full" style={{ background: 'var(--chart-current)' }} />
          Last 30 days
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span
            className="h-2 w-2 rounded-full"
            style={{ background: 'color-mix(in srgb, var(--chart-previous) 40%, transparent)' }}
          />
          30 days before
        </span>
      </figcaption>
      {/* Tables ignore the 1px sr-only size: hide a wrapper instead. */}
      <div className="sr-only">
        <table>
          <caption>Daily {label}</caption>
          <thead>
            <tr>
              <th scope="col">Day</th>
              <th scope="col">Last 30 days</th>
              <th scope="col">Same day, 30 days before</th>
            </tr>
          </thead>
          <tbody>
            {current.map((d, i) => (
              <tr key={d.date}>
                <th scope="row">{fmt(d.date)}</th>
                <td>{d.count}</td>
                <td>{previous[i]?.count ?? 0}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </figure>
  );
}
