const MAX_ROWS = 7;

export function StatTile({ label, value, icon: Icon, loading }) {
    return (
        <div className="surface flex items-center gap-4 p-5">
            <span className="grid size-12 shrink-0 place-items-center rounded-field bg-primary/12 text-primary">
                <Icon className="size-6" aria-hidden="true" />
            </span>
            <div className="min-w-0">
                <p className="text-sm text-base-content/70">{label}</p>
                {loading ? (
                    <span className="skeleton mt-1 block h-8 w-14" />
                ) : (
                    <p className="text-3xl font-semibold">{value}</p>
                )}
            </div>
        </div>
    );
}

/** One whole split into a few parts. Each part has a `slot`, the chart colour it keeps. */
export function SegmentedBar({ title, parts }) {
    const total = parts.reduce((sum, part) => sum + part.value, 0);
    const share = (value) => Math.round((value / total) * 100);
    const describe = (part) => `${part.name}: ${part.value} (${share(part.value)}%)`;

    return (
        <figure className="surface p-5">
            <figcaption className="mb-4 font-semibold">{title}</figcaption>
            {total === 0 ? (
                <p className="text-sm text-base-content/70">Chưa có dữ liệu.</p>
            ) : (
                <>
                    <div className="flex h-7 gap-0.5" role="img" aria-label={parts.map(describe).join(", ")}>
                        {parts
                            .filter((part) => part.value > 0)
                            .map((part) => (
                                <div
                                    key={part.name}
                                    title={describe(part)}
                                    className="flex min-w-1.5 basis-0 items-center rounded-sm px-2 text-xs font-semibold"
                                    style={{
                                        flexGrow: part.value,
                                        backgroundColor: `var(--chart-${part.slot})`,
                                        color: `var(--chart-${part.slot}-ink)`,
                                    }}
                                >
                                    {/* A narrow block prints nothing: the number is in the legend. */}
                                    {share(part.value) >= 15 && `${share(part.value)}%`}
                                </div>
                            ))}
                    </div>
                    <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm">
                        {parts.map((part) => (
                            <li key={part.name} className="flex items-center gap-2">
                                <span
                                    aria-hidden="true"
                                    className="size-3 rounded-[3px]"
                                    style={{ backgroundColor: `var(--chart-${part.slot})` }}
                                />
                                {part.name}
                                <span className="font-semibold">{part.value}</span>
                            </li>
                        ))}
                    </ul>
                </>
            )}
        </figure>
    );
}

/** Horizontal bars, largest first. Rows beyond the first few are added together. */
export function RankedBars({ title, items }) {
    const rows =
        items.length > MAX_ROWS + 1
            ? [
                  ...items.slice(0, MAX_ROWS),
                  { name: "Danh mục khác", count: items.slice(MAX_ROWS).reduce((sum, item) => sum + item.count, 0) },
              ]
            : items;
    const largest = Math.max(1, ...rows.map((row) => row.count));

    return (
        <figure className="surface p-5">
            <figcaption className="mb-4 font-semibold">{title}</figcaption>
            {rows.length === 0 ? (
                <p className="text-sm text-base-content/70">Chưa có dữ liệu.</p>
            ) : (
                <ul className="space-y-3">
                    {rows.map((row) => (
                        <li key={row.name} className="grid grid-cols-[minmax(0,7rem)_1fr_auto] items-center gap-3 text-sm">
                            <span className="truncate" title={row.name}>
                                {row.name}
                            </span>
                            <span aria-hidden="true" className="block h-4">
                                <span
                                    className="block h-full min-w-1 rounded-r-sm"
                                    style={{ width: `${(row.count / largest) * 100}%`, backgroundColor: "var(--chart-1)" }}
                                />
                            </span>
                            <span className="font-semibold tabular-nums">{row.count}</span>
                        </li>
                    ))}
                </ul>
            )}
        </figure>
    );
}
