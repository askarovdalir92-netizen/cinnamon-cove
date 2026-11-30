// Изометрическая отрисовка города: сетка, примитивы (короб, крыши, цилиндр, окна) и тени.
// Координаты в клетках: gx — вправо-вниз, gy — влево-вниз, z — высота в пикселях.

import type { ReactNode } from 'react';

export const TW = 64; // ширина клетки на экране
export const TH = 32; // высота клетки на экране
export const GRID = 46; // карта GRID×GRID клеток
export const OX = GRID * (TW / 2); // сдвиг, чтобы карта начиналась с x = 0
export const OY = 160; // запас сверху под высокие здания
export const MAP_W = GRID * TW;
export const MAP_H = GRID * TH + OY + 40;

export type P = [number, number];

export const iso = (gx: number, gy: number, z = 0): P => [(gx - gy) * (TW / 2) + OX, (gx + gy) * (TH / 2) - z + OY];
export const pts = (list: P[]) => list.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');

/** Осветлить (f > 0) или затемнить (f < 0) цвет #rrggbb. */
export function shade(hex: string, f: number): string {
  const n = parseInt(hex.slice(1), 16);
  const ch = (v: number) => Math.round(f >= 0 ? v + (255 - v) * f : v * (1 + f));
  const r = ch((n >> 16) & 255), g = ch((n >> 8) & 255), b = ch(n & 255);
  return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`;
}

const LINE = 'rgba(40,28,20,0.35)';

/** Мягкая тень на земле под объектом. */
export function Shadow({ x, y, w, d, k = 0.6 }: { x: number; y: number; w: number; d: number; k?: number }) {
  const off = k;
  return <polygon points={pts([iso(x + off, y + off), iso(x + w + off, y + off), iso(x + w + off, y + d + off), iso(x + off, y + d + off)])} fill="rgba(30,40,30,0.18)" />;
}

/** Короб: правая и левая стены + верх. */
export function Box({
  x, y, w, d, h, z = 0, color, top, strokeOn = true,
}: { x: number; y: number; w: number; d: number; h: number; z?: number; color: string; top?: string; strokeOn?: boolean }) {
  const s = strokeOn ? LINE : 'none';
  const right = [iso(x + w, y, z), iso(x + w, y + d, z), iso(x + w, y + d, z + h), iso(x + w, y, z + h)];
  const left = [iso(x, y + d, z), iso(x + w, y + d, z), iso(x + w, y + d, z + h), iso(x, y + d, z + h)];
  const tp = [iso(x, y, z + h), iso(x + w, y, z + h), iso(x + w, y + d, z + h), iso(x, y + d, z + h)];
  return (
    <g>
      <polygon points={pts(left)} fill={shade(color, -0.18)} stroke={s} strokeWidth="0.8" />
      <polygon points={pts(right)} fill={shade(color, 0.04)} stroke={s} strokeWidth="0.8" />
      <polygon points={pts(tp)} fill={top ?? shade(color, 0.22)} stroke={s} strokeWidth="0.8" />
    </g>
  );
}

/** Двускатная крыша; конёк вдоль оси x (axis 'x') или y. */
export function GableRoof({
  x, y, w, d, z, rh, color, axis = 'x', over = 0.15,
}: { x: number; y: number; w: number; d: number; z: number; rh: number; color: string; axis?: 'x' | 'y'; over?: number }) {
  const x0 = x - over, y0 = y - over, x1 = x + w + over, y1 = y + d + over;
  if (axis === 'x') {
    const ym = (y0 + y1) / 2;
    const back = [iso(x0, y0, z), iso(x1, y0, z), iso(x1, ym, z + rh), iso(x0, ym, z + rh)];
    const front = [iso(x0, y1, z), iso(x1, y1, z), iso(x1, ym, z + rh), iso(x0, ym, z + rh)];
    const gable = [iso(x + w, y, z), iso(x + w, y + d, z), iso(x + w, (y + y + d) / 2, z + rh)];
    return (
      <g>
        <polygon points={pts(back)} fill={shade(color, 0.12)} stroke={LINE} strokeWidth="0.8" />
        <polygon points={pts(gable)} fill={shade(color, -0.05)} stroke={LINE} strokeWidth="0.8" opacity="0.95" />
        <polygon points={pts(front)} fill={shade(color, -0.12)} stroke={LINE} strokeWidth="0.8" />
        <RoofLines a={iso(x0, y1, z)} b={iso(x1, y1, z)} c={iso(x1, ym, z + rh)} d={iso(x0, ym, z + rh)} color={shade(color, -0.3)} />
      </g>
    );
  }
  const xm = (x0 + x1) / 2;
  const back = [iso(x0, y0, z), iso(x0, y1, z), iso(xm, y1, z + rh), iso(xm, y0, z + rh)];
  const front = [iso(x1, y0, z), iso(x1, y1, z), iso(xm, y1, z + rh), iso(xm, y0, z + rh)];
  const gable = [iso(x, y + d, z), iso(x + w, y + d, z), iso((x + x + w) / 2, y + d, z + rh)];
  return (
    <g>
      <polygon points={pts(back)} fill={shade(color, 0.12)} stroke={LINE} strokeWidth="0.8" />
      <polygon points={pts(gable)} fill={shade(color, -0.18)} stroke={LINE} strokeWidth="0.8" />
      <polygon points={pts(front)} fill={shade(color, -0.02)} stroke={LINE} strokeWidth="0.8" />
      <RoofLines a={iso(x1, y0, z)} b={iso(x1, y1, z)} c={iso(xm, y1, z + rh)} d={iso(xm, y0, z + rh)} color={shade(color, -0.3)} />
    </g>
  );
}

/** Полосы черепицы на скате: несколько линий параллельно карнизу. */
function RoofLines({ a, b, c, d, color }: { a: P; b: P; c: P; d: P; color: string }) {
  const lines: ReactNode[] = [];
  for (let i = 1; i < 5; i++) {
    const t = i / 5;
    const p = [a[0] + (d[0] - a[0]) * t, a[1] + (d[1] - a[1]) * t];
    const q = [b[0] + (c[0] - b[0]) * t, b[1] + (c[1] - b[1]) * t];
    lines.push(<line key={i} x1={p[0]} y1={p[1]} x2={q[0]} y2={q[1]} stroke={color} strokeWidth="0.7" opacity="0.5" />);
  }
  return <g>{lines}</g>;
}

/** Четырёхскатная (шатровая) крыша. */
export function HipRoof({ x, y, w, d, z, rh, color, over = 0.15 }: { x: number; y: number; w: number; d: number; z: number; rh: number; color: string; over?: number }) {
  const x0 = x - over, y0 = y - over, x1 = x + w + over, y1 = y + d + over;
  const inset = Math.min(w, d) / 2;
  const r0 = iso(x0 + inset, (y0 + y1) / 2, z + rh), r1 = iso(x1 - inset, (y0 + y1) / 2, z + rh);
  const [c00, c10, c11, c01] = [iso(x0, y0, z), iso(x1, y0, z), iso(x1, y1, z), iso(x0, y1, z)];
  return (
    <g stroke={LINE} strokeWidth="0.8">
      <polygon points={pts([c00, c10, r1, r0])} fill={shade(color, 0.14)} />
      <polygon points={pts([c00, c01, r0])} fill={shade(color, 0.05)} />
      <polygon points={pts([c10, c11, r1])} fill={shade(color, -0.04)} />
      <polygon points={pts([c01, c11, r1, r0])} fill={shade(color, -0.14)} />
    </g>
  );
}

/** Плоская крыша с парапетом. */
export function FlatRoof({ x, y, w, d, z, color }: { x: number; y: number; w: number; d: number; z: number; color: string }) {
  return (
    <g>
      <Box x={x} y={y} w={w} d={d} h={4} z={z} color={shade(color, -0.1)} top={shade(color, 0.1)} />
      <polygon points={pts([iso(x + 0.25, y + 0.25, z + 4), iso(x + w - 0.25, y + 0.25, z + 4), iso(x + w - 0.25, y + d - 0.25, z + 4), iso(x + 0.25, y + d - 0.25, z + 4)])} fill={shade(color, -0.05)} />
    </g>
  );
}

/** Окна на правой (вдоль y) и левой (вдоль x) стенах. */
export function Windows({
  x, y, w, d, h, z = 0, floors, color = '#8fc6e0', frame = '#ffffff', lit = false,
}: { x: number; y: number; w: number; d: number; h: number; z?: number; floors: number; color?: string; frame?: string; lit?: boolean }) {
  const out: ReactNode[] = [];
  const fh = h / floors;
  const glass = lit ? '#ffe39a' : color;
  for (let f = 0; f < floors; f++) {
    const z0 = z + f * fh + fh * 0.32, z1 = z + f * fh + fh * 0.78;
    const nR = Math.max(1, Math.round(d * 1.1));
    for (let i = 0; i < nR; i++) {
      const a = y + (i + 0.25) * (d / nR), b = y + (i + 0.75) * (d / nR);
      out.push(<polygon key={`r${f}-${i}`} points={pts([iso(x + w, a, z0), iso(x + w, b, z0), iso(x + w, b, z1), iso(x + w, a, z1)])} fill={glass} stroke={frame} strokeWidth="1.1" />);
    }
    const nL = Math.max(1, Math.round(w * 1.1));
    for (let i = 0; i < nL; i++) {
      const a = x + (i + 0.25) * (w / nL), b = x + (i + 0.75) * (w / nL);
      out.push(<polygon key={`l${f}-${i}`} points={pts([iso(a, y + d, z0), iso(b, y + d, z0), iso(b, y + d, z1), iso(a, y + d, z1)])} fill={shade(glass, -0.15)} stroke={frame} strokeWidth="1.1" />);
    }
  }
  return <g>{out}</g>;
}

/** Дверь на левой стене (смотрит на зрителя). */
export function Door({ x, y, w, d, at = 0.5, color = '#7a4b2a', h = 16 }: { x: number; y: number; w: number; d: number; at?: number; color?: string; h?: number }) {
  const a = x + w * at - 0.22, b = x + w * at + 0.22;
  return <polygon points={pts([iso(a, y + d, 0), iso(b, y + d, 0), iso(b, y + d, h), iso(a, y + d, h)])} fill={color} stroke="rgba(0,0,0,0.3)" strokeWidth="0.8" />;
}

/** Вертикальный цилиндр (башня, столб, бассейн). */
export function Cylinder({ x, y, r, h, z = 0, color, top }: { x: number; y: number; r: number; h: number; z?: number; color: string; top?: string }) {
  const [cx, cy] = iso(x, y, z);
  const rx = r * TW * 0.5 * 1.41, ry = r * TH * 0.5 * 1.41;
  return (
    <g>
      <path d={`M${cx - rx} ${cy} A${rx} ${ry} 0 0 0 ${cx + rx} ${cy} L${cx + rx} ${cy - h} A${rx} ${ry} 0 0 1 ${cx - rx} ${cy - h} Z`} fill={color} stroke={LINE} strokeWidth="0.8" />
      <path d={`M${cx - rx} ${cy} A${rx} ${ry} 0 0 0 ${cx} ${cy + ry} L${cx} ${cy + ry - h} A${rx} ${ry} 0 0 1 ${cx - rx} ${cy - h} Z`} fill={shade(color, -0.15)} />
      <ellipse cx={cx} cy={cy - h} rx={rx} ry={ry} fill={top ?? shade(color, 0.2)} stroke={LINE} strokeWidth="0.8" />
    </g>
  );
}

/** Дерево: ствол + крона. kind: лиственное, ель, пальма, фруктовое (fruit — цвет плодов). */
export function Tree({ x, y, kind = 'leaf', s = 1, fruit }: { x: number; y: number; kind?: 'leaf' | 'pine' | 'palm' | 'fruit'; s?: number; fruit?: string }) {
  const [cx, cy] = iso(x, y);
  return (
    <g>
      <ellipse cx={cx + 6 * s} cy={cy + 3 * s} rx={16 * s} ry={7 * s} fill="rgba(30,40,30,0.2)" />
      <rect x={cx - 2.5 * s} y={cy - 18 * s} width={5 * s} height={18 * s} fill="#7a5233" rx={1.5 * s} />
      {kind === 'pine' ? (
        <g>
          {[0, 1, 2].map((k) => (
            <polygon key={k} points={pts([[cx - (17 - k * 4) * s, cy - (14 + k * 13) * s], [cx + (17 - k * 4) * s, cy - (14 + k * 13) * s], [cx, cy - (36 + k * 13) * s]])} fill={shade('#3f7d4a', k * 0.08)} stroke="rgba(0,0,0,0.15)" />
          ))}
        </g>
      ) : kind === 'palm' ? (
        <g fill="#5aa04a" stroke="rgba(0,0,0,0.15)">
          {[-60, -20, 20, 60, 180].map((a, k) => (
            <ellipse key={k} cx={cx + Math.cos((a * Math.PI) / 180) * 12 * s} cy={cy - 30 * s + Math.sin((a * Math.PI) / 180) * 5 * s} rx={14 * s} ry={4 * s} transform={`rotate(${a / 2} ${cx} ${cy - 30 * s})`} />
          ))}
        </g>
      ) : (
        <g>
          <circle cx={cx - 8 * s} cy={cy - 24 * s} r={11 * s} fill="#4f9a52" />
          <circle cx={cx + 8 * s} cy={cy - 25 * s} r={11 * s} fill="#468d4a" />
          <circle cx={cx} cy={cy - 34 * s} r={12 * s} fill="#5cab5c" />
          <circle cx={cx - 3 * s} cy={cy - 38 * s} r={5 * s} fill="#79c172" opacity="0.8" />
          {kind === 'fruit' && fruit && [[-8, -22], [6, -30], [-2, -40], [10, -20], [-12, -32]].map(([dx, dy], k) => (
            <circle key={k} cx={cx + dx * s} cy={cy + dy * s} r={2.6 * s} fill={fruit} stroke="rgba(0,0,0,0.2)" strokeWidth="0.5" />
          ))}
        </g>
      )}
    </g>
  );
}

/** Ромб-плитка на земле (площадка, корт, мощение). */
export function Tile({ x, y, w, d, color, stroke = 'rgba(0,0,0,0.12)', z = 0 }: { x: number; y: number; w: number; d: number; color: string; stroke?: string; z?: number }) {
  return <polygon points={pts([iso(x, y, z), iso(x + w, y, z), iso(x + w, y + d, z), iso(x, y + d, z)])} fill={color} stroke={stroke} strokeWidth="1" />;
}
