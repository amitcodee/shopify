/**
 * A numbered process diagram drawn as inline SVG (no image request, sharp at any size, follows
 * the light and dark marketing themes). Wide screens get a left-to-right flow, phones a top-down
 * one. The steps are also in the SVG's <desc> and a visually hidden list, so screen readers,
 * search engines and answer engines read the same process the picture shows.
 */
export interface FlowStep {
  label: string;
  detail?: string;
}

export interface Flow {
  title: string;
  steps: FlowStep[];
  caption?: string;
}

/** Greedy word wrap into at most `maxLines` lines of about `maxChars` characters. */
function wrap(text: string, maxChars: number, maxLines: number): string[] {
  const lines: string[] = [];
  let line = '';
  for (const word of text.split(/\s+/)) {
    const next = line ? `${line} ${word}` : word;
    if (next.length > maxChars && line) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  if (line) lines.push(line);
  if (lines.length > maxLines) {
    const kept = lines.slice(0, maxLines);
    kept[maxLines - 1] = `${kept[maxLines - 1]!.replace(/[\s,.;:]+$/, '')}…`;
    return kept;
  }
  return lines;
}

function Arrowhead({ id }: { id: string }) {
  return (
    <defs>
      <marker
        id={id}
        viewBox="0 0 10 10"
        refX="8"
        refY="5"
        markerWidth="7"
        markerHeight="7"
        orient="auto-start-reverse"
      >
        <path d="M0 0 L10 5 L0 10 z" className="fill-mk-accent" />
      </marker>
    </defs>
  );
}

function describe(flow: Flow): string {
  return flow.steps
    .map((s, i) => `${i + 1}. ${s.label}${s.detail ? `: ${s.detail}` : ''}`)
    .join(' ');
}

/** Left-to-right boxes, for up to four steps on wide screens (drawn at about 1:1 scale). */
function Wide({ flow, id, className }: { flow: Flow; id: string; className: string }) {
  const n = flow.steps.length;
  const W = 600;
  const gap = 28;
  const boxW = (W - gap * (n - 1)) / n;
  const chars = Math.max(10, Math.floor(boxW / 8.6));
  const subChars = Math.max(12, Math.floor(boxW / 6.9));
  const H = 150;
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      role="img"
      aria-labelledby={`${id}-t ${id}-d`}
      className={`h-auto w-full ${className}`}
    >
      <title id={`${id}-t`}>{flow.title}</title>
      <desc id={`${id}-d`}>{describe(flow)}</desc>
      <Arrowhead id={`${id}-a`} />
      {flow.steps.map((step, i) => {
        const x = i * (boxW + gap);
        const label = wrap(step.label, chars, 2);
        const detail = step.detail ? wrap(step.detail, subChars, 3) : [];
        return (
          <g key={step.label}>
            <rect
              x={x + 1}
              y={1}
              width={boxW - 2}
              height={H - 2}
              rx={14}
              className="fill-mk-surface stroke-mk-line"
              strokeWidth={1.25}
            />
            <circle cx={x + 26} cy={28} r={13} className="fill-mk-accent" />
            <text
              x={x + 26}
              y={32.5}
              textAnchor="middle"
              className="fill-mk-bg text-[12.5px] font-semibold"
            >
              {i + 1}
            </text>
            {label.map((l, j) => (
              <text
                key={l}
                x={x + 14}
                y={66 + j * 18}
                className="fill-mk-fg text-[14px] font-semibold"
              >
                {l}
              </text>
            ))}
            {detail.map((l, j) => (
              <text
                key={l}
                x={x + 14}
                y={66 + label.length * 18 + 6 + j * 15.5}
                className="fill-mk-muted text-[12px]"
              >
                {l}
              </text>
            ))}
            {i < n - 1 ? (
              <line
                x1={x + boxW + 3}
                y1={H / 2}
                x2={x + boxW + gap - 5}
                y2={H / 2}
                className="stroke-mk-accent"
                strokeWidth={2}
                markerEnd={`url(#${id}-a)`}
              />
            ) : null}
          </g>
        );
      })}
    </svg>
  );
}

/** Top-down rows: phones always, and wide screens when there are five or more steps. */
function Tall({
  flow,
  id,
  W,
  className,
  labelled,
}: {
  flow: Flow;
  id: string;
  W: number;
  className: string;
  labelled: boolean;
}) {
  const wide = W > 500;
  const rowH = wide ? 62 : 84;
  const gap = wide ? 18 : 24;
  const H = flow.steps.length * rowH + (flow.steps.length - 1) * gap;
  const labelChars = Math.floor((W - 70) / 8.4);
  const detailChars = Math.floor((W - 70) / 6.6);
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className={`h-auto w-full ${className}`}
      {...(labelled
        ? { role: 'img', 'aria-labelledby': `${id}-tt ${id}-td` }
        : { 'aria-hidden': true })}
    >
      {labelled ? (
        <>
          <title id={`${id}-tt`}>{flow.title}</title>
          <desc id={`${id}-td`}>{describe(flow)}</desc>
        </>
      ) : null}
      <Arrowhead id={`${id}-${W}`} />
      {flow.steps.map((step, i) => {
        const y = i * (rowH + gap);
        const label = wrap(step.label, labelChars, 1);
        const detail = step.detail ? wrap(step.detail, detailChars, wide ? 1 : 2) : [];
        return (
          <g key={step.label}>
            <rect
              x={1}
              y={y + 1}
              width={W - 2}
              height={rowH - 2}
              rx={12}
              className="fill-mk-surface stroke-mk-line"
              strokeWidth={1.25}
            />
            <circle cx={28} cy={y + rowH / 2} r={13} className="fill-mk-accent" />
            <text
              x={28}
              y={y + rowH / 2 + 4.5}
              textAnchor="middle"
              className="fill-mk-bg text-[12.5px] font-semibold"
            >
              {i + 1}
            </text>
            <text
              x={54}
              y={y + (detail.length ? (wide ? 27 : 31) : rowH / 2 + 5)}
              className="fill-mk-fg text-[14.5px] font-semibold"
            >
              {label[0]}
            </text>
            {detail.map((l, j) => (
              <text
                key={l}
                x={54}
                y={y + (wide ? 46 : 52) + j * 16}
                className="fill-mk-muted text-[12.5px]"
              >
                {l}
              </text>
            ))}
            {i < flow.steps.length - 1 ? (
              <line
                x1={28}
                y1={y + rowH + 2}
                x2={28}
                y2={y + rowH + gap - 3}
                className="stroke-mk-accent"
                strokeWidth={2}
                markerEnd={`url(#${id}-${W})`}
              />
            ) : null}
          </g>
        );
      })}
    </svg>
  );
}

export function FlowDiagram({ flow, id }: { flow: Flow; id: string }) {
  return (
    <figure className="rounded-2xl bg-mk-subtle p-4 ring-1 ring-mk-line sm:p-6">
      {flow.steps.length <= 4 ? (
        <Wide flow={flow} id={id} className="hidden sm:block" />
      ) : (
        <Tall flow={flow} id={id} W={600} className="hidden sm:block" labelled />
      )}
      <Tall flow={flow} id={id} W={360} className="sm:hidden" labelled={false} />
      <ol className="sr-only">
        {flow.steps.map((s) => (
          <li key={s.label}>
            {s.label}
            {s.detail ? `: ${s.detail}` : ''}
          </li>
        ))}
      </ol>
      <figcaption className="mt-4 text-sm leading-6 text-mk-muted">
        <span className="font-semibold text-mk-fg">{flow.title}.</span>
        {flow.caption ? ` ${flow.caption}` : ''}
      </figcaption>
    </figure>
  );
}
