import * as React from "react";

import { cn } from "@/lib/utils";

import { buildMonotonePath, niceScale } from "./line-chart-utils";

export interface LineChartSeries {
  dataKey: string;
  label: string;
}

export interface LineChartPoint {
  date: string;
}

const CHART_HEIGHT = 240;
const PADDING = { bottom: 28, left: 48, right: 16, top: 16 };
const Y_TICK_COUNT = 4;
const TOOLTIP_HALF_WIDTH = 72;
const TOOLTIP_ESTIMATED_HEIGHT = 72;

const paletteStyle = `
[data-slot="line-chart"] { --line-chart-1: #3a81f6; --line-chart-2: #eb6834; }
.dark [data-slot="line-chart"] { --line-chart-2: #d95926; }
`;

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

function seriesValue(point: LineChartPoint, dataKey: string): number {
  return Number((point as unknown as Record<string, unknown>)[dataKey]) || 0;
}

function formatValue(value: unknown): string {
  return Number(value ?? 0).toLocaleString();
}

export function LineChart({
  ariaLabel,
  className,
  data,
  dateLabel,
  formatTickLabel,
  series,
}: {
  ariaLabel: string;
  className?: string;
  data: readonly LineChartPoint[];
  dateLabel: string;
  formatTickLabel?: (value: string) => string;
  series: readonly LineChartSeries[];
}) {
  const containerRef = React.useRef<HTMLDivElement | null>(null);
  const [width, setWidth] = React.useState(0);
  const [activeIndex, setActiveIndex] = React.useState<number | null>(null);

  React.useEffect(() => {
    const element = containerRef.current;
    if (!element || typeof ResizeObserver === "undefined") {
      return;
    }
    const observer = new ResizeObserver((entries) => {
      const next = entries[0]?.contentRect.width ?? 0;
      setWidth((previous) => (Math.abs(previous - next) < 0.5 ? previous : next));
    });
    observer.observe(element);
    return () => {
      observer.disconnect();
    };
  }, []);

  const plot = React.useMemo(() => {
    if (width <= 0 || data.length === 0 || series.length === 0) {
      return null;
    }
    const innerWidth = width - PADDING.left - PADDING.right;
    const innerHeight = CHART_HEIGHT - PADDING.top - PADDING.bottom;
    if (innerWidth <= 0) {
      return null;
    }
    const max = Math.max(
      0,
      ...data.flatMap((point) => series.map((item) => seriesValue(point, item.dataKey))),
    );
    const { ticks, top } = niceScale(max, Y_TICK_COUNT);
    const stepX = data.length > 1 ? innerWidth / (data.length - 1) : 0;
    const xAt = (index: number) => PADDING.left + index * stepX;
    const yAt = (value: number) => PADDING.top + innerHeight - (value / top) * innerHeight;
    const lines = series.map((item, slot) => {
      const points = data.map((point, index) => ({
        x: xAt(index),
        y: yAt(seriesValue(point, item.dataKey)),
      }));
      return {
        ...item,
        color: `var(--line-chart-${slot + 1})`,
        path: buildMonotonePath(points),
        points,
      };
    });

    const targetTicks = clamp(Math.round(innerWidth / 110), 3, 7);
    const stride = Math.max(1, Math.ceil((data.length - 1) / (targetTicks - 1)));
    const tickIndexes: number[] = [];
    for (let index = 0; index < data.length; index += stride) {
      tickIndexes.push(index);
    }
    const lastIndex = data.length - 1;
    const lastTick = tickIndexes[tickIndexes.length - 1] ?? 0;
    if (tickIndexes.length > 1 && lastIndex - lastTick < stride * 0.4) {
      tickIndexes.pop();
    }
    if ((tickIndexes[tickIndexes.length - 1] ?? 0) !== lastIndex) {
      tickIndexes.push(lastIndex);
    }

    return { innerHeight, lines, stepX, tickIndexes, ticks, top, xAt, yAt };
  }, [data, series, width]);

  const indexFromClientX = React.useCallback(
    (clientX: number): number | null => {
      if (data.length === 0) {
        return null;
      }
      const element = containerRef.current;
      if (!element || !plot || plot.stepX === 0) {
        return 0;
      }
      const rect = element.getBoundingClientRect();
      return clamp(
        Math.round((clientX - rect.left - PADDING.left) / plot.stepX),
        0,
        data.length - 1,
      );
    },
    [data.length, plot],
  );

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (data.length === 0) {
      return;
    }
    const lastIndex = data.length - 1;
    const current = activeIndex ?? -1;
    const nextIndex: number | null | undefined =
      event.key === "ArrowRight"
        ? Math.min(current + 1, lastIndex)
        : event.key === "ArrowLeft"
          ? Math.max(current - 1, 0)
          : event.key === "Home"
            ? 0
            : event.key === "End"
              ? lastIndex
              : event.key === "Escape"
                ? null
                : undefined;
    if (nextIndex === undefined) {
      return;
    }
    event.preventDefault();
    setActiveIndex(nextIndex);
  };

  const pointIndex = activeIndex === null ? 0 : clamp(activeIndex, 0, data.length - 1);
  const active = activeIndex !== null && plot ? data[pointIndex] : null;
  const activeX = plot ? plot.xAt(pointIndex) : 0;
  const tooltipLeft = plot ? clamp(activeX, TOOLTIP_HALF_WIDTH, width - TOOLTIP_HALF_WIDTH) : 0;
  const anchorYs = plot ? plot.lines.map((l) => l.points[pointIndex]?.y ?? 0) : [];
  const anchorAbove = anchorYs.length > 0 ? Math.min(...anchorYs) : 0;
  const anchorBelow = anchorYs.length > 0 ? Math.max(...anchorYs) : 0;
  const flip = anchorAbove < TOOLTIP_ESTIMATED_HEIGHT;

  return (
    <div ref={containerRef} data-slot="line-chart" className={cn("relative w-full", className)}>
      <style>{paletteStyle}</style>
      <div className="mb-2 flex items-center gap-4 text-xs">
        {series.map((item, slot) => (
          <span className="flex items-center gap-1.5" key={item.dataKey}>
            <span
              aria-hidden="true"
              className="h-0.5 w-3 rounded-full"
              style={{ backgroundColor: `var(--line-chart-${slot + 1})` }}
            />
            <span className="text-muted-foreground">{item.label}</span>
          </span>
        ))}
      </div>

      <table className="sr-only">
        <caption>{ariaLabel}</caption>
        <thead>
          <tr>
            <th scope="col">{dateLabel}</th>
            {series.map((item) => (
              <th key={item.dataKey} scope="col">
                {item.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.map((point) => (
            <tr key={point.date}>
              <td>{point.date}</td>
              {series.map((item) => (
                <td key={item.dataKey}>{seriesValue(point, item.dataKey).toLocaleString()}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>

      <div className="relative" style={{ height: CHART_HEIGHT }}>
        {plot ? (
          <svg aria-hidden="true" height={CHART_HEIGHT} width={width}>
            {plot.ticks.map((tick) => (
              <g key={tick}>
                <line
                  stroke="var(--border)"
                  x1={PADDING.left}
                  x2={width - PADDING.right}
                  y1={plot.yAt(tick)}
                  y2={plot.yAt(tick)}
                />
                <text
                  className="fill-muted-foreground font-mono"
                  fontSize="10"
                  textAnchor="end"
                  x={PADDING.left - 8}
                  y={plot.yAt(tick) + 3}
                >
                  {tick.toLocaleString()}
                </text>
              </g>
            ))}
            {plot.tickIndexes.map((index) => (
              <text
                className="fill-muted-foreground font-mono"
                fontSize="10"
                key={index}
                textAnchor={index === 0 ? "start" : index === data.length - 1 ? "end" : "middle"}
                x={plot.xAt(index)}
                y={CHART_HEIGHT - 8}
              >
                {formatTickLabel
                  ? formatTickLabel(data[index]?.date ?? "")
                  : (data[index]?.date ?? "")}
              </text>
            ))}
            {active && (
              <line
                stroke="var(--muted-foreground)"
                strokeOpacity={0.45}
                x1={activeX}
                x2={activeX}
                y1={PADDING.top}
                y2={CHART_HEIGHT - PADDING.bottom}
              />
            )}
            {plot.lines.map((line) => (
              <g key={line.dataKey}>
                <path
                  d={line.path}
                  fill="none"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  stroke={line.color}
                />
                <circle
                  cx={line.points[line.points.length - 1]?.x ?? 0}
                  cy={line.points[line.points.length - 1]?.y ?? 0}
                  fill={line.color}
                  r={4}
                  stroke="var(--card)"
                  strokeWidth={2}
                />
                {active && (
                  <circle
                    cx={line.points[pointIndex]?.x ?? 0}
                    cy={line.points[pointIndex]?.y ?? 0}
                    fill={line.color}
                    r={4}
                    stroke="var(--card)"
                    strokeWidth={2}
                  />
                )}
              </g>
            ))}
          </svg>
        ) : (
          <div aria-hidden="true" style={{ height: CHART_HEIGHT }} />
        )}

        <div
          aria-label={ariaLabel}
          aria-orientation="horizontal"
          aria-valuemax={data.length > 0 ? data.length : undefined}
          aria-valuemin={data.length > 0 ? 1 : undefined}
          aria-valuenow={activeIndex !== null ? pointIndex + 1 : undefined}
          aria-valuetext={
            active
              ? `${active.date}: ${series
                  .map((item) => `${item.label} ${formatValue(seriesValue(active, item.dataKey))}`)
                  .join(", ")}`
              : undefined
          }
          className="focus-visible:outline-none"
          onBlur={() => setActiveIndex(null)}
          onKeyDown={handleKeyDown}
          onMouseLeave={() => setActiveIndex(null)}
          onMouseMove={(event) => {
            const index = indexFromClientX(event.clientX);
            if (index !== null) {
              setActiveIndex(index);
            }
          }}
          role="slider"
          style={{
            bottom: PADDING.bottom,
            left: PADDING.left,
            position: "absolute",
            right: PADDING.right,
            top: PADDING.top,
          }}
          tabIndex={0}
        />

        {active ? (
          <div
            aria-hidden="true"
            className={cn(
              "pointer-events-none absolute z-10 grid min-w-36 -translate-x-1/2 gap-1 rounded-md border border-border/50 bg-popover px-2.5 py-1.5 text-xs shadow-md",
              flip ? "translate-y-0" : "-translate-y-full",
            )}
            style={{ left: tooltipLeft, top: flip ? anchorBelow + 10 : anchorAbove - 10 }}
          >
            <div className="font-mono text-muted-foreground">{active.date}</div>
            {series.map((item, slot) => (
              <div className="flex items-center justify-between gap-3" key={item.dataKey}>
                <span className="flex items-center gap-1.5 text-muted-foreground">
                  <span
                    className="h-0.5 w-3 rounded-full"
                    style={{ backgroundColor: `var(--line-chart-${slot + 1})` }}
                  />
                  {item.label}
                </span>
                <span className="font-mono font-medium text-foreground tabular-nums">
                  {formatValue(seriesValue(active, item.dataKey))}
                </span>
              </div>
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
}
