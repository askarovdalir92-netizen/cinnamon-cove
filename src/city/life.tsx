// Жизнь города: жители, которые ходят по дорогам и занимаются делами, чайки, лодки,
// и мелкая детализация (кусты, цветы, камни, фонари, грядки, пляж).
// Всё простое: фигурки из нескольких фигур, движение — CSS-анимации и один цикл requestAnimationFrame.

import { useEffect, useRef, type ReactNode } from 'react';
import type { GameState } from '../game/types';
import { AREAS } from '../content/city';
import { areaUnlocked, nextTaskIndex } from '../game/engine';
import { iso, shade, type P } from './iso';
import { FILLER, LAND, RIVER, ROADS, TREES } from './world';
import type { PropSpec } from './props';

// ─── Внешность ───

export interface Look {
  skin: string;
  hair: string;
  shirt: string;
  pants: string;
  hat?: 'helmet' | 'cap' | 'straw';
  long?: boolean; // длинные волосы
  kid?: boolean;
}

const SKIN = ['#f3c9a5', '#e0ac85', '#c98d62', '#8d5a3b'];
const L = (skin: number, hair: string, shirt: string, pants: string, extra: Partial<Look> = {}): Look => ({ skin: SKIN[skin], hair, shirt, pants, ...extra });

export const LOOKS = {
  agatha: L(0, '#d9d4cc', '#9b6fb5', '#5c4a6e', { long: true }),
  theo: L(1, '#5b3a22', '#3d7cc9', '#3a3f4a', { hat: 'cap' }),
  lina: L(0, '#8a3b22', '#e86a5a', '#2f3e57', { long: true }),
  roy: L(2, '#2b2b2b', '#ffffff', '#1f3554', { hat: 'cap' }),
  sonya: L(0, '#e0b25a', '#ffb703', '#3d7cc9', { long: true, kid: true }),
  marco: L(1, '#3a2a1e', '#ff8a35', '#45526a', { hat: 'helmet' }),
  kid: L(3, '#1d1d1d', '#3fb36b', '#2d3a55', { kid: true }),
  gardener: L(2, '#4a3222', '#7cb342', '#6b5a43', { hat: 'straw' }),
};

const WALKER_LOOKS: Look[] = [
  L(0, '#6a4b33', '#2bb3a5', '#34495e'),
  L(3, '#1d1d1d', '#f2c12e', '#2c3e50', { long: true }),
  L(1, '#a0522d', '#e74c3c', '#3b3b4f'),
  L(2, '#2b2b2b', '#8e7cc3', '#4a4a4a', { long: true }),
  L(0, '#d9b36c', '#5dade2', '#566573', { hat: 'cap' }),
  L(1, '#3a2a1e', '#f39c12', '#2e4053', { kid: true }),
  L(0, '#c0c0c0', '#a3c585', '#5d4e37', { hat: 'straw' }),
];

export type Pose = 'walk' | 'idle' | 'hammer' | 'water' | 'fish' | 'jump' | 'chat' | 'sweep' | 'wave';

/** Фигурка человека. Ноги в точке (0,0), лицом к зрителю, «вправо» — куда идёт. */
export function Person({ look, pose, tool }: { look: Look; pose: Pose; tool?: ReactNode }) {
  const s = (look.kid ? 0.72 : 1) * 1.25;
  const legs = look.pants;
  return (
    <g className={`person pose-${pose}`} transform={`scale(${s})`}>
      <ellipse cx="0" cy="0" rx="7" ry="2.6" fill="rgba(20,30,25,0.28)" />
      <g className="body">
        {pose === 'fish' ? (
          // сидит: ноги вперёд
          <g fill={legs}>
            <rect x="-3.5" y="-7" width="9" height="3" rx="1.4" />
            <rect x="3.2" y="-7" width="2.6" height="7" rx="1.2" />
          </g>
        ) : (
          <>
            <rect className="leg l" x="-3.3" y="-11" width="2.7" height="11" rx="1.3" fill={legs} />
            <rect className="leg r" x="0.6" y="-11" width="2.7" height="11" rx="1.3" fill={shade(legs, -0.08)} />
          </>
        )}
        <g transform={pose === 'fish' ? 'translate(0 4)' : undefined}>
          {look.long && <rect x="-4.3" y="-26" width="8.6" height="9" rx="3" fill={look.hair} />}
          <rect className="arm l" x="-6.4" y="-19.5" width="2.4" height="8.5" rx="1.2" fill={shade(look.shirt, -0.1)} />
          <rect x="-4.6" y="-20.5" width="9.2" height="11" rx="3.2" fill={look.shirt} />
          <rect x="-4.6" y="-20.5" width="9.2" height="3" rx="1.5" fill="#fff" opacity="0.18" />
          <g className="arm r">
            <rect x="4" y="-19.5" width="2.4" height="8.5" rx="1.2" fill={shade(look.shirt, -0.1)} />
            <circle cx="5.2" cy="-10.8" r="1.4" fill={look.skin} />
            {tool}
          </g>
          <circle cx="0" cy="-24.5" r="4.6" fill={look.skin} />
          <path d="M-4.7 -24.8 A4.7 4.7 0 0 1 4.7 -24.8 Q2 -27 -4.7 -24.8 Z" fill={look.hair} />
          <circle cx="-1.6" cy="-24" r="0.6" fill="#2b2b2b" />
          <circle cx="1.6" cy="-24" r="0.6" fill="#2b2b2b" />
          {look.hat === 'helmet' && <path d="M-5.4 -25.6 A5.4 5 0 0 1 5.4 -25.6 L6.6 -25 L-6.6 -25 Z" fill="#ffc93d" stroke="#d9a21a" strokeWidth="0.6" />}
          {look.hat === 'cap' && <path d="M-4.8 -26 A4.8 4.4 0 0 1 4.8 -26 L8 -25.6 L-4.8 -25.6 Z" fill="#2f4660" />}
          {look.hat === 'straw' && <><ellipse cx="0" cy="-27" rx="8" ry="2" fill="#e6c77a" /><path d="M-4 -27 A4 3.4 0 0 1 4 -27 Z" fill="#d9b45e" /></>}
        </g>
      </g>
    </g>
  );
}

const Hammer = <g><rect x="4.6" y="-17" width="1.2" height="7" fill="#7a5233" /><rect x="3" y="-18.5" width="4.4" height="2.4" rx="0.6" fill="#8c949c" /></g>;
const Can = <g><rect x="5.5" y="-12.5" width="5" height="4" rx="1" fill="#3d9be9" /><path d="M10.5 -11.5 L13.5 -13" stroke="#3d9be9" strokeWidth="1.2" /></g>;
const Broom = <g><rect x="4.8" y="-18" width="1" height="16" fill="#a0784a" /><path d="M3 -2 L5.3 -4 L7.6 -2 Z" fill="#d9b45e" /></g>;
const Rod = (
  <g>
    <path d="M5.5 -11 L22 -24" stroke="#5a3f28" strokeWidth="0.9" />
    <path className="line" d="M22 -24 L23 -6" stroke="#fff" strokeWidth="0.5" opacity="0.8" />
    <circle className="float" cx="23" cy="-6" r="1.1" fill="#ef4d5a" />
  </g>
);

const at = (x: number, y: number) => { const [a, b] = iso(x, y); return `translate(${a.toFixed(1)} ${b.toFixed(1)})`; };
const delay = (k: number) => ({ '--d': `${(-k * 0.37) % 3}s` }) as React.CSSProperties;

// ─── Жители, которые стоят на месте и чем-то заняты ───

interface Actor { x: number; y: number; look: Look; pose: Pose; tool?: ReactNode; flip?: boolean; bubble?: boolean }

const AREA_ACTORS: Actor[][] = [
  // дом Агаты
  [
    { x: 4.4, y: 12.6, look: LOOKS.agatha, pose: 'water', tool: Can },
    { x: 9.4, y: 13.2, look: LOOKS.kid, pose: 'jump' },
  ],
  // причал
  [
    { x: 12.9, y: 35.8, look: LOOKS.theo, pose: 'fish', tool: Rod },
    { x: 7.2, y: 34.8, look: LOOKS.roy, pose: 'chat', bubble: true },
    { x: 7.9, y: 35.4, look: WALKER_LOOKS[3], pose: 'chat', flip: true },
  ],
  // школа
  [
    { x: 18.2, y: 11, look: LOOKS.sonya, pose: 'jump' },
    { x: 19.6, y: 11.4, look: LOOKS.kid, pose: 'jump' },
    { x: 15.6, y: 10.4, look: LOOKS.lina, pose: 'wave' },
  ],
  // площадь
  [
    { x: 16.2, y: 20.6, look: WALKER_LOOKS[0], pose: 'chat', bubble: true },
    { x: 16.9, y: 21.1, look: WALKER_LOOKS[1], pose: 'chat', flip: true },
    { x: 11.6, y: 17.2, look: LOOKS.gardener, pose: 'sweep', tool: Broom },
  ],
  // рынок
  [
    { x: 37.2, y: 15.4, look: LOOKS.marco, pose: 'chat', bubble: true },
    { x: 38, y: 15.9, look: WALKER_LOOKS[6], pose: 'chat', flip: true },
    { x: 33.6, y: 11.6, look: WALKER_LOOKS[2], pose: 'sweep', tool: Broom },
  ],
  // яхт-клуб
  [
    { x: 31.6, y: 28.2, look: LOOKS.roy, pose: 'wave' },
    { x: 27.2, y: 26.2, look: WALKER_LOOKS[4], pose: 'fish', tool: Rod },
  ],
  // маяк
  [
    { x: 39.4, y: 31.6, look: WALKER_LOOKS[0], pose: 'idle' },
  ],
];

/** Строитель у объекта, который строится следующим. */
function builderSpot(p: PropSpec): [number, number] {
  return [p.x + (p.w ?? 1) + 0.35, p.y + (p.d ?? 1) * 0.6];
}

/** Неподвижные жители (для сортировки по глубине вместе с домами). */
export function actors(s: GameState): { key: string; depth: number; node: ReactNode }[] {
  const out: { key: string; depth: number; node: ReactNode }[] = [];
  AREAS.forEach((a, ai) => {
    if (!areaUnlocked(s, ai)) return;
    AREA_ACTORS[ai]?.forEach((c, k) => {
      out.push({
        key: `a${ai}-${k}`,
        depth: c.x + c.y + 0.3,
        node: (
          <g transform={at(c.x, c.y)} style={delay(ai * 3 + k)}>
            <g transform={c.flip ? 'scale(-1 1)' : undefined}><Person look={c.look} pose={c.pose} tool={c.tool} /></g>
            {c.bubble && <Bubble />}
          </g>
        ),
      });
    });
    const ti = nextTaskIndex(s, ai);
    const task = ti >= 0 ? a.tasks[ti] : null;
    if (task && task.prop.kind !== 'boat' && task.prop.kind !== 'buoy') {
      const [bx, by] = builderSpot(task.prop);
      out.push({
        key: `b${ai}`,
        depth: bx + by + 0.3,
        node: (
          <g transform={at(bx, by)}>
            <g transform="scale(-1 1)"><Person look={LOOKS.marco} pose="hammer" tool={Hammer} /></g>
          </g>
        ),
      });
    }
  });
  return out;
}

function Bubble() {
  return (
    <g className="bubble" transform="translate(6 -38)">
      <rect x="-1" y="-9" width="17" height="10" rx="5" fill="#fff" stroke="rgba(0,0,0,0.12)" />
      <path d="M2 0.5 L1 4 L5 0.5 Z" fill="#fff" />
      {[3.5, 7.5, 11.5].map((x, i) => <circle key={i} className="bdot" cx={x} cy="-4" r="1.1" fill="#6b7a8c" style={{ animationDelay: `${i * 0.18}s` }} />)}
    </g>
  );
}

// ─── Прохожие на дорогах ───

interface WalkerDef { path: [number, number][]; start: number; speed: number; look: Look; side: number; dog?: boolean }

const BEACH: [number, number][] = [[26, 40.6], [30, 40], [34, 40.2], [38, 41.2]];
const WALKERS: WalkerDef[] = [
  { path: ROADS[0], start: 0.12, speed: 20, look: WALKER_LOOKS[0], side: -5, dog: true },
  { path: ROADS[0], start: 0.55, speed: 17, look: WALKER_LOOKS[1], side: 5 },
  { path: ROADS[0], start: 0.82, speed: 24, look: WALKER_LOOKS[5], side: -4 },
  { path: ROADS[1], start: 0.3, speed: 16, look: WALKER_LOOKS[6], side: 4 },
  { path: ROADS[2], start: 0.5, speed: 19, look: WALKER_LOOKS[2], side: -4 },
  { path: ROADS[3], start: 0.2, speed: 18, look: WALKER_LOOKS[3], side: 4 },
  { path: ROADS[4], start: 0.7, speed: 15, look: WALKER_LOOKS[4], side: -4 },
  { path: BEACH, start: 0.4, speed: 12, look: WALKER_LOOKS[5], side: 0 },
];

function Dog() {
  return (
    <g className="dog" transform="translate(-14 0)">
      <ellipse cx="0" cy="0" rx="5" ry="1.8" fill="rgba(20,30,25,0.25)" />
      <g className="dog-body">
        <rect x="-4" y="-7" width="8" height="4" rx="2" fill="#c98d4a" />
        <rect className="leg l" x="-3.5" y="-4" width="1.4" height="4" fill="#a8743f" />
        <rect className="leg r" x="2" y="-4" width="1.4" height="4" fill="#a8743f" />
        <circle cx="4.5" cy="-8" r="2.6" fill="#c98d4a" />
        <path d="M3.4 -10 L3 -12.4 L5 -10.4 Z" fill="#8a5a2b" />
        <path className="tail" d="M-4 -6 Q-7 -9 -6.4 -10.5" stroke="#a8743f" strokeWidth="1.3" fill="none" strokeLinecap="round" />
      </g>
    </g>
  );
}

export function Walkers() {
  const refs = useRef<(SVGGElement | null)[]>([]);
  useEffect(() => {
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const tracks = WALKERS.map((w) => {
      const p = w.path.map(([x, y]) => iso(x, y));
      const seg = p.slice(1).map((q, i) => Math.hypot(q[0] - p[i][0], q[1] - p[i][1]));
      return { p, seg, len: seg.reduce((a, b) => a + b, 0) };
    });
    const st = WALKERS.map((w, i) => ({ s: w.start * tracks[i].len, dir: i % 2 ? -1 : 1, pause: 0 }));
    const pointAt = (i: number, s: number): P => {
      const { p, seg } = tracks[i];
      for (let k = 0; k < seg.length; k++) {
        if (s <= seg[k] || k === seg.length - 1) {
          const f = Math.min(1, s / seg[k]);
          return [p[k][0] + (p[k + 1][0] - p[k][0]) * f, p[k][1] + (p[k + 1][1] - p[k][1]) * f];
        }
        s -= seg[k];
      }
      return p[0];
    };
    let last = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      WALKERS.forEach((w, i) => {
        const g = refs.current[i];
        if (!g) return;
        const m = st[i];
        if (reduce) m.pause = 1;
        else if (m.pause > 0) m.pause -= dt;
        else {
          m.s += m.dir * w.speed * dt;
          const len = tracks[i].len;
          if (m.s > len || m.s < 0) { m.s = Math.max(0, Math.min(len, m.s)); m.dir *= -1; m.pause = 1.5 + Math.random() * 2.5; }
          else if (Math.random() < dt * 0.06) m.pause = 1 + Math.random() * 2; // иногда останавливается осмотреться
        }
        const [x, y] = pointAt(i, m.s);
        // направление на экране: вправо или влево по ходу движения
        const [ax] = pointAt(i, Math.max(0, m.s - 2));
        const [bx] = pointAt(i, Math.min(tracks[i].len, m.s + 2));
        const right = (bx - ax) * m.dir >= 0;
        g.setAttribute('transform', `translate(${x.toFixed(1)} ${(y + w.side).toFixed(1)})`);
        (g.firstElementChild as SVGGElement).setAttribute('transform', right ? '' : 'scale(-1 1)');
        g.classList.toggle('walking', m.pause <= 0);
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);
  return (
    <g className="walkers">
      {WALKERS.map((w, i) => (
        <g key={i} ref={(el) => { refs.current[i] = el; }}>
          <g>
            {w.dog && <Dog />}
            <Person look={w.look} pose="walk" />
          </g>
        </g>
      ))}
    </g>
  );
}

// ─── Небо и море: чайки, лодки ───

export function SeaLife() {
  const gull = (k: number) => (
    <g className="gull" style={{ animationDelay: `${-k * 0.23}s` }}>
      <path d="M-7 0 Q-3.5 -4 0 0 Q3.5 -4 7 0" stroke="#fff" strokeWidth="2" fill="none" strokeLinecap="round" />
      <path d="M-7 0 Q-3.5 -4 0 0 Q3.5 -4 7 0" stroke="#5b6b7a" strokeWidth="0.6" fill="none" strokeLinecap="round" />
    </g>
  );
  const loops: { c: [number, number]; rx: number; ry: number; dur: number; n: number }[] = [
    { c: [46, 36], rx: 140, ry: 60, dur: 22, n: 2 },
    { c: [6, 44], rx: 110, ry: 45, dur: 18, n: 2 },
    { c: [34, 5], rx: 160, ry: 70, dur: 26, n: 1 },
    { c: [20, 33], rx: 90, ry: 40, dur: 16, n: 1 },
  ];
  const boats: { from: [number, number]; to: [number, number]; dur: number; sail: string }[] = [
    { from: [49, 12], to: [52, 24], dur: 40, sail: '#ffffff' },
    { from: [18, 47], to: [30, 46.5], dur: 55, sail: '#ffd36b' },
    { from: [0, 47], to: [7, 49], dur: 35, sail: '#ff8a8a' },
  ];
  return (
    <g className="sea-life">
      {boats.map((b, i) => {
        const [x1, y1] = iso(...b.from), [x2, y2] = iso(...b.to);
        return (
          <g key={`b${i}`}>
            <animateTransform attributeName="transform" type="translate" values={`${x1} ${y1};${x2} ${y2};${x1} ${y1}`} dur={`${b.dur}s`} repeatCount="indefinite" />
            <g className="boat-bob" style={{ animationDelay: `${-i}s` }}>
              <ellipse cx="0" cy="4" rx="20" ry="5" fill="#ffffff" opacity="0.35" />
              <path d="M-16 -2 L16 -2 L11 5 L-11 5 Z" fill="#8a5a3b" />
              <rect x="-0.8" y="-30" width="1.6" height="28" fill="#5a3f28" />
              <path d="M1 -29 L1 -4 L15 -4 Z" fill={b.sail} />
              <path d="M-1 -26 L-1 -5 L-11 -5 Z" fill={shade(b.sail, -0.08)} />
            </g>
          </g>
        );
      })}
      {loops.map((l, i) => {
        const [cx, cy] = iso(...l.c);
        const d = `M${cx - l.rx} ${cy} a${l.rx} ${l.ry} 0 1 0 ${l.rx * 2} 0 a${l.rx} ${l.ry} 0 1 0 ${-l.rx * 2} 0`;
        return Array.from({ length: l.n }, (_, k) => (
          <g key={`g${i}-${k}`}>
            <animateMotion dur={`${l.dur}s`} repeatCount="indefinite" path={d} begin={`${-k * l.dur * 0.15 - i * 3}s`} />
            <g transform={`translate(0 ${-k * 10})`}>{gull(i * 2 + k)}</g>
          </g>
        ));
      })}
    </g>
  );
}

// ─── Детализация: кусты, цветы, камни, фонари, грядки, пляж ───

function rng(seed: number) {
  return () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
}
function inPoly(x: number, y: number, poly: [number, number][]) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
function distToLine(x: number, y: number, line: [number, number][]) {
  let best = Infinity;
  for (let i = 1; i < line.length; i++) {
    const [ax, ay] = line[i - 1], [bx, by] = line[i];
    const dx = bx - ax, dy = by - ay;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
    best = Math.min(best, Math.hypot(x - ax - t * dx, y - ay - t * dy));
  }
  return best;
}

const OCCUPIED: { x: number; y: number; w: number; d: number }[] = [
  ...AREAS.flatMap((a) => a.tasks.map((t) => ({ x: t.prop.x - 0.6, y: t.prop.y - 0.6, w: (t.prop.w ?? 1.2) + 1.2, d: (t.prop.d ?? 1.2) + 1.2 }))),
  ...AREAS.map((a) => ({ x: a.label[0] - 1.5, y: a.label[1] - 1, w: 3, d: 2 })),
  ...AREA_ACTORS.flat().map((c) => ({ x: c.x - 0.7, y: c.y - 0.7, w: 1.4, d: 1.4 })),
  ...FILLER.map((f) => ({ x: f.spec.x - 0.5, y: f.spec.y - 0.5, w: (f.spec.w ?? 1) + 1, d: (f.spec.d ?? 1) + 1 })),
  ...TREES.map(([x, y]) => ({ x: x - 0.7, y: y - 0.7, w: 1.4, d: 1.4 })),
];
function free(x: number, y: number, road = 1.2) {
  if (!inPoly(x, y, LAND)) return false;
  if (distToLine(x, y, RIVER) < 2.6) return false;
  if (ROADS.some((r) => distToLine(x, y, r) < road)) return false;
  return !OCCUPIED.some((o) => x > o.x && x < o.x + o.w && y > o.y && y < o.y + o.d);
}

function Bush({ x, y, c }: { x: number; y: number; c: string }) {
  const [a, b] = iso(x, y);
  return (
    <g>
      <ellipse cx={a + 3} cy={b + 1} rx="11" ry="4.5" fill="rgba(30,50,30,0.2)" />
      <circle cx={a - 5} cy={b - 5} r="6" fill={shade(c, -0.08)} />
      <circle cx={a + 5} cy={b - 5} r="6.5" fill={shade(c, -0.12)} />
      <circle cx={a} cy={b - 9} r="7" fill={c} />
      <circle cx={a - 2} cy={b - 12} r="2.6" fill="#fff" opacity="0.18" />
    </g>
  );
}
function Flowers({ x, y, c }: { x: number; y: number; c: string }) {
  const [a, b] = iso(x, y);
  return (
    <g>
      {[[-6, 0], [-2, -3], [3, -1], [6, 2], [0, 3], [-4, 4], [5, -4]].map(([dx, dy], i) => (
        <g key={i}>
          <path d={`M${a + dx} ${b + dy} l0 -4`} stroke="#4f8a3d" strokeWidth="1" />
          <circle cx={a + dx} cy={b + dy - 4.5} r="1.9" fill={i % 3 === 2 ? '#fff6c2' : c} />
        </g>
      ))}
    </g>
  );
}
function Rock({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  const [a, b] = iso(x, y);
  return (
    <g>
      <ellipse cx={a + 2 * s} cy={b + 1} rx={9 * s} ry={3.5 * s} fill="rgba(0,0,0,0.15)" />
      <path d={`M${a - 8 * s} ${b} Q${a - 7 * s} ${b - 9 * s} ${a} ${b - 9 * s} Q${a + 8 * s} ${b - 8 * s} ${a + 8 * s} ${b} Z`} fill="#a7a9a2" />
      <path d={`M${a - 5 * s} ${b - 5 * s} Q${a - 2 * s} ${b - 8 * s} ${a + 3 * s} ${b - 8 * s}`} stroke="#c9cbc4" strokeWidth={2 * s} fill="none" strokeLinecap="round" />
    </g>
  );
}
function LampPost({ x, y }: { x: number; y: number }) {
  const [a, b] = iso(x, y);
  return (
    <g>
      <ellipse cx={a} cy={b} rx="4" ry="1.6" fill="rgba(0,0,0,0.2)" />
      <rect x={a - 1} y={b - 34} width="2" height="34" fill="#3b3f46" />
      <rect x={a - 3.5} y={b - 40} width="7" height="7" rx="2" fill="#fff1b8" stroke="#3b3f46" strokeWidth="1.2" />
      <circle className="lamp-glow" cx={a} cy={b - 36.5} r="9" fill="#ffe27a" opacity="0.25" />
    </g>
  );
}
function Umbrella({ x, y, c }: { x: number; y: number; c: string }) {
  const [a, b] = iso(x, y);
  return (
    <g>
      <rect x={a + 4} y={b - 2} width="16" height="7" rx="1.5" fill={shade(c, 0.3)} transform={`skewX(-30)`} style={{ transformOrigin: `${a}px ${b}px` }} />
      <rect x={a - 0.8} y={b - 26} width="1.6" height="26" fill="#f4f1ea" />
      <path d={`M${a - 16} ${b - 22} Q${a} ${b - 36} ${a + 16} ${b - 22} Z`} fill={c} />
      <path d={`M${a - 6} ${b - 28} Q${a} ${b - 36} ${a + 6} ${b - 28}`} fill="#fff" opacity="0.5" />
    </g>
  );
}
function Beds({ x, y, w, d }: { x: number; y: number; w: number; d: number }) {
  const rows = Math.floor(d / 0.7);
  return (
    <g>
      {Array.from({ length: rows }, (_, r) => {
        const yy = y + r * 0.7;
        const [a1, b1] = iso(x, yy), [a2, b2] = iso(x + w, yy), [a3, b3] = iso(x + w, yy + 0.45), [a4, b4] = iso(x, yy + 0.45);
        return (
          <g key={r}>
            <polygon points={`${a1},${b1} ${a2},${b2} ${a3},${b3} ${a4},${b4}`} fill="#9a6b45" />
            {Array.from({ length: Math.floor(w / 0.5) }, (_, k) => {
              const [px, py] = iso(x + 0.25 + k * 0.5, yy + 0.22);
              return <circle key={k} cx={px} cy={py - 3} r="3.2" fill={r % 2 ? '#6fb34f' : '#8bc34a'} />;
            })}
          </g>
        );
      })}
    </g>
  );
}

/** Вся мелкая детализация. Расставляется один раз, детерминированно (одинаково у всех игроков). */
export function decor(): { key: string; depth: number; node: ReactNode }[] {
  const out: { key: string; depth: number; node: ReactNode }[] = [];
  const r = rng(7);
  const bushC = ['#5aa357', '#4f9a52', '#6cb760', '#3f8a4a'];
  const flowerC = ['#e5566f', '#f2c12e', '#8a5cc7', '#ff8a5c', '#ffffff'];
  let placed = 0;
  for (let i = 0; i < 900 && placed < 150; i++) {
    const x = r() * 46, y = r() * 43;
    if (!free(x, y)) continue;
    placed++;
    const kind = r();
    const key = `d${i}`;
    if (kind < 0.42) out.push({ key, depth: x + y, node: <Bush x={x} y={y} c={bushC[Math.floor(r() * bushC.length)]} /> });
    else if (kind < 0.75) out.push({ key, depth: x + y - 0.5, node: <Flowers x={x} y={y} c={flowerC[Math.floor(r() * flowerC.length)]} /> });
    else if (kind < 0.86) out.push({ key, depth: x + y, node: <Rock x={x} y={y} s={0.6 + r() * 0.5} /> });
    else out.push({ key, depth: x + y + 0.5, node: <Tree_ x={x} y={y} pine={r() < 0.4} s={0.7 + r() * 0.35} /> });
  }
  // фонари вдоль главной дороги
  const main = ROADS[0];
  for (let k = 1; k < main.length; k++) {
    const [ax, ay] = main[k - 1], [bx, by] = main[k];
    const len = Math.hypot(bx - ax, by - ay);
    for (let t = 1.5; t < len; t += 3.5) {
      const x = ax + ((bx - ax) * t) / len + ((by - ay) / len) * 1.1;
      const y = ay + ((by - ay) * t) / len - ((bx - ax) / len) * 1.1;
      if (free(x, y, 0.9)) out.push({ key: `l${k}-${t}`, depth: x + y, node: <LampPost x={x} y={y} /> });
    }
  }
  // камни у воды
  const rs = rng(21);
  for (let i = 0, n = 0; i < 400 && n < 28; i++) {
    const x = rs() * 50 - 2, y = rs() * 50 - 2;
    if (inPoly(x, y, LAND)) continue;
    const near = distToLine(x, y, [...LAND, LAND[0]]);
    if (near < 0.9 || near > 2.4 || x < 0.2 || y < 0.2) continue;
    n++;
    out.push({ key: `r${i}`, depth: -50 + x + y, node: <Rock x={x} y={y} s={0.7 + rs() * 0.7} /> });
  }
  // пляж с зонтиками
  ([[27, 39.6, '#ef4d5a'], [30.5, 39.2, '#2bb3a5'], [34, 39.5, '#ffc93d'], [36.5, 40.1, '#8b6cff']] as const).forEach(([x, y, c], i) =>
    out.push({ key: `u${i}`, depth: x + y, node: <Umbrella x={x} y={y} c={c} /> }));
  // грядки у дома Агаты и на окраине
  ([[0.6, 13.5, 2.2, 2.8], [41, 2.5, 3.5, 2.8]] as const).forEach(([x, y, w, d], i) => {
    if (free(x + w / 2, y + d / 2, 0.8)) out.push({ key: `bed${i}`, depth: -90 + x + y, node: <Beds x={x} y={y} w={w} d={d} /> });
  });
  return out;
}

function Tree_({ x, y, pine, s }: { x: number; y: number; pine: boolean; s: number }) {
  const [a, b] = iso(x, y);
  return (
    <g transform={`translate(${a} ${b}) scale(${s}) translate(${-a} ${-b})`}>
      <ellipse cx={a + 6} cy={b + 3} rx="15" ry="6" fill="rgba(30,40,30,0.2)" />
      <rect x={a - 2.5} y={b - 18} width="5" height="18" fill="#7a5233" rx="1.5" />
      {pine ? (
        [0, 1, 2].map((k) => <polygon key={k} points={`${a - (17 - k * 4)},${b - (14 + k * 13)} ${a + (17 - k * 4)},${b - (14 + k * 13)} ${a},${b - (36 + k * 13)}`} fill={shade('#3f7d4a', k * 0.08)} />)
      ) : (
        <g className="sway" style={{ transformOrigin: `${a}px ${b}px` }}>
          <circle cx={a - 8} cy={b - 24} r="11" fill="#4f9a52" />
          <circle cx={a + 8} cy={b - 25} r="11" fill="#468d4a" />
          <circle cx={a} cy={b - 34} r="12" fill="#5cab5c" />
          <circle cx={a - 3} cy={b - 38} r="5" fill="#79c172" opacity="0.8" />
        </g>
      )}
    </g>
  );
}

const LAND_PTS = LAND.map(([x, y]) => iso(x, y).join(',')).join(' ');

/** Пена прибоя вдоль берега (рисуется между мелководьем и пляжем). */
export function Surf() {
  return <polygon points={LAND_PTS} fill="none" stroke="#ffffff" strokeOpacity="0.6" strokeWidth="48" strokeLinejoin="round" className="surf" />;
}

/** Пятна травы разного оттенка — земля не выглядит плоской заливкой. */
export function GrassPatches() {
  const r = rng(3);
  const patches = Array.from({ length: 80 }, () => [r() * 46, r() * 43, 40 + r() * 70, r()] as const).filter(([x, y]) => inPoly(x, y, LAND));
  return (
    <g clipPath="url(#landclip)">
      {patches.map(([x, y, rr, t], i) => {
        const [a, b] = iso(x, y);
        return <ellipse key={i} cx={a} cy={b} rx={rr} ry={rr * 0.5} fill={t < 0.5 ? '#9dc77a' : '#b9da93'} opacity="0.6" />;
      })}
    </g>
  );
}
