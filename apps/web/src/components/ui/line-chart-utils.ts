export interface Point {
  x: number;
  y: number;
}

export function niceScale(max: number, count = 4): { step: number; ticks: number[]; top: number } {
  if (!Number.isFinite(max) || max <= 0) {
    return { step: 1, ticks: [0, 1], top: 1 };
  }
  const rawStep = max / count;
  const magnitude = 10 ** Math.floor(Math.log10(rawStep));
  const normalized = rawStep / magnitude;
  const factor =
    normalized <= 1 ? 1 : normalized <= 2 ? 2 : normalized <= 2.5 ? 2.5 : normalized <= 5 ? 5 : 10;
  const step = factor * magnitude;
  const top = Math.ceil(max / step) * step;
  const ticks: number[] = [];
  const tickCount = Math.round(top / step);
  for (let i = 0; i <= tickCount; i += 1) {
    ticks.push(Number((i * step).toFixed(10)));
  }
  return { step, ticks, top };
}

export function buildMonotonePath(points: Point[]): string {
  const n = points.length;
  const first = points[0];
  if (n === 0 || !first) return "";
  if (n === 1) return `M ${fmt(first.x)} ${fmt(first.y)}`;

  const xs = points.map((p) => p.x);
  const ys = points.map((p) => p.y);
  const at = (array: number[], index: number) => array[index] ?? 0;

  const deltas: number[] = [];
  for (let i = 0; i < n - 1; i += 1) {
    const dx = at(xs, i + 1) - at(xs, i);
    deltas.push(dx === 0 ? 0 : (at(ys, i + 1) - at(ys, i)) / dx);
  }

  const tangents: number[] = [];
  for (let i = 0; i < n; i += 1) {
    if (i === 0) tangents.push(at(deltas, 0));
    else if (i === n - 1) tangents.push(at(deltas, n - 2));
    else {
      const dPrev = at(deltas, i - 1);
      const dNext = at(deltas, i);
      tangents.push(dPrev * dNext <= 0 ? 0 : (dPrev + dNext) / 2);
    }
  }

  for (let i = 0; i < n - 1; i += 1) {
    const delta = at(deltas, i);
    if (delta === 0) {
      tangents[i] = 0;
      tangents[i + 1] = 0;
      continue;
    }
    const alpha = at(tangents, i) / delta;
    const beta = at(tangents, i + 1) / delta;
    const hypot = Math.hypot(alpha, beta);
    if (hypot > 3) {
      const tau = 3 / hypot;
      tangents[i] = tau * alpha * delta;
      tangents[i + 1] = tau * beta * delta;
    }
  }

  const segments: string[] = [`M ${fmt(first.x)} ${fmt(first.y)}`];
  for (let i = 0; i < n - 1; i += 1) {
    const dx = (at(xs, i + 1) - at(xs, i)) / 3;
    const c1x = at(xs, i) + dx;
    const c1y = at(ys, i) + at(tangents, i) * dx;
    const c2x = at(xs, i + 1) - dx;
    const c2y = at(ys, i + 1) - at(tangents, i + 1) * dx;
    segments.push(
      `C ${fmt(c1x)} ${fmt(c1y)}, ${fmt(c2x)} ${fmt(c2y)}, ${fmt(at(xs, i + 1))} ${fmt(at(ys, i + 1))}`,
    );
  }
  return segments.join(" ");
}

function fmt(value: number): string {
  return Number.isFinite(value) ? String(Math.round(value * 100) / 100) : "0";
}
