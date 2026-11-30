// Библиотека объектов города. Каждый объект умеет рисоваться в двух состояниях:
// broken — до задачи (руины, стройплощадка, обломки), built — после, в одном из 3 вариантов дизайна.

import type { ReactNode } from 'react';
import type { Text } from '../game/types';
import { Box, Cylinder, Door, FlatRoof, GableRoof, HipRoof, Shadow, Tile, Tree, Windows, iso, pts, shade } from './iso';

export type PropKind =
  | 'clear' | 'plaza' | 'building' | 'flowerbed' | 'bench' | 'gazebo' | 'grove' | 'fruit' | 'flag'
  | 'playset' | 'court' | 'carousel' | 'sandbox' | 'kiosk' | 'fountain' | 'lamp' | 'statue' | 'stage'
  | 'planters' | 'fence' | 'truck' | 'tents' | 'crane' | 'bridge' | 'pier' | 'boat' | 'barrels' | 'crates'
  | 'buoy' | 'lighthouse' | 'beacon' | 'hatch' | 'telescope' | 'nets';

export interface PropSpec {
  kind: PropKind;
  x: number;
  y: number;
  w?: number; // размер в клетках (для зданий, площадок, моста, причала)
  d?: number;
  floors?: number;
  roof?: 'gable' | 'hip' | 'flat';
  lit?: number; // для маяка: включён свет выбранного цвета
}

// ─── Палитры дизайнов ───

interface BuildingStyle { wall: string; roof: string; trim: string; door: string; name: Text }
export const BUILDING_STYLES: BuildingStyle[] = [
  { wall: '#efe2c6', roof: '#b4533a', trim: '#ffffff', door: '#6b3f22', name: { ru: 'Терракота', en: 'Terracotta' } },
  { wall: '#dfe8ef', roof: '#3f5f80', trim: '#ffffff', door: '#2f4660', name: { ru: 'Морской', en: 'Nautical' } },
  { wall: '#c89f74', roof: '#55744a', trim: '#f4ead6', door: '#4d3220', name: { ru: 'Дерево и мох', en: 'Timber & moss' } },
];

const PALETTES: Record<string, { c: string[]; names: Text[] }> = {
  default: { c: ['#d9534f', '#3d7cc9', '#3f9b5a'], names: [{ ru: 'Красный', en: 'Red' }, { ru: 'Синий', en: 'Blue' }, { ru: 'Зелёный', en: 'Green' }] },
  wood: { c: ['#a8743f', '#6f4a2c', '#d2b48c'], names: [{ ru: 'Дуб', en: 'Oak' }, { ru: 'Орех', en: 'Walnut' }, { ru: 'Беление', en: 'Whitewash' }] },
  metal: { c: ['#3b3f46', '#8c949c', '#b08d57'], names: [{ ru: 'Чугун', en: 'Cast iron' }, { ru: 'Сталь', en: 'Steel' }, { ru: 'Бронза', en: 'Bronze' }] },
  flowers: { c: ['#e5566f', '#f2c12e', '#8a5cc7'], names: [{ ru: 'Розы', en: 'Roses' }, { ru: 'Подсолнухи', en: 'Sunflowers' }, { ru: 'Лаванда', en: 'Lavender' }] },
  stone: { c: ['#d8d2c4', '#a9b3bc', '#c9a27a'], names: [{ ru: 'Известняк', en: 'Limestone' }, { ru: 'Гранит', en: 'Granite' }, { ru: 'Песчаник', en: 'Sandstone' }] },
  light: { c: ['#ffd36b', '#e8f4ff', '#7fd0ff'], names: [{ ru: 'Тёплый', en: 'Warm' }, { ru: 'Белый', en: 'White' }, { ru: 'Голубой', en: 'Blue' }] },
  trees: { c: ['leaf', 'pine', 'palm'], names: [{ ru: 'Дубы', en: 'Oaks' }, { ru: 'Ели', en: 'Firs' }, { ru: 'Пальмы', en: 'Palms' }] },
  fruit: { c: ['#d63c3c', '#c8c83a', '#f08a24'], names: [{ ru: 'Яблоня', en: 'Apple' }, { ru: 'Груша', en: 'Pear' }, { ru: 'Апельсин', en: 'Orange' }] },
};

const PALETTE_OF: Partial<Record<PropKind, keyof typeof PALETTES>> = {
  bench: 'wood', fence: 'wood', pier: 'wood', crates: 'wood', hatch: 'wood', nets: 'wood',
  lamp: 'metal', crane: 'default', telescope: 'metal',
  flowerbed: 'flowers', planters: 'flowers',
  statue: 'stone', fountain: 'stone', bridge: 'stone', plaza: 'stone',
  beacon: 'light', grove: 'trees', fruit: 'fruit',
};

/** Названия трёх вариантов дизайна для объекта. */
export function variantNames(kind: PropKind): Text[] {
  if (kind === 'building' || kind === 'lighthouse') return BUILDING_STYLES.map((s) => s.name);
  return PALETTES[PALETTE_OF[kind] ?? 'default'].names;
}

const col = (kind: PropKind, v: number) => PALETTES[PALETTE_OF[kind] ?? 'default'].c[v] ?? PALETTES.default.c[0];

// ─── Сломанное состояние ───

function Rubble({ x, y, w = 2, d = 2 }: { x: number; y: number; w?: number; d?: number }) {
  const stones: ReactNode[] = [];
  let seed = Math.floor(x * 31 + y * 17);
  const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
  for (let i = 0; i < 9 * w; i++) {
    const [px, py] = iso(x + rnd() * w, y + rnd() * d);
    const r = 3 + rnd() * 5;
    stones.push(<ellipse key={i} cx={px} cy={py - r * 0.5} rx={r * 1.3} ry={r} fill={shade('#8b8178', rnd() * 0.4 - 0.2)} stroke="rgba(0,0,0,0.25)" strokeWidth="0.6" />);
  }
  const [a, b] = iso(x + w * 0.3, y + d * 0.5);
  return (
    <g>
      <Tile x={x - 0.2} y={y - 0.2} w={w + 0.4} d={d + 0.4} color="rgba(110,95,80,0.35)" stroke="none" />
      <line x1={a - 14} y1={b - 6} x2={a + 18} y2={b - 16} stroke="#7a5536" strokeWidth="4" strokeLinecap="round" />
      <line x1={a + 4} y1={b + 2} x2={a + 30} y2={b - 2} stroke="#8e6a48" strokeWidth="3.5" strokeLinecap="round" />
      {stones}
    </g>
  );
}

/** Стройплощадка: колышки, сигнальная лента, стопка досок. */
function Site({ x, y, w = 1, d = 1 }: { x: number; y: number; w?: number; d?: number }) {
  const c = [iso(x, y), iso(x + w, y), iso(x + w, y + d), iso(x, y + d)];
  return (
    <g>
      <Tile x={x} y={y} w={w} d={d} color="rgba(150,120,80,0.35)" stroke="none" />
      <polygon points={pts(c.map(([px, py]) => [px, py - 9] as [number, number]))} fill="none" stroke="#f2b134" strokeWidth="2" strokeDasharray="5 4" />
      {c.map(([px, py], i) => <rect key={i} x={px - 1.5} y={py - 13} width="3" height="13" fill="#7a5536" />)}
      <Box x={x + w * 0.3} y={y + d * 0.35} w={w * 0.4} d={d * 0.25} h={5} color="#b58a5a" />
    </g>
  );
}

function Ruin({ x, y, w, d, h }: { x: number; y: number; w: number; d: number; h: number }) {
  const wall = '#9d958a';
  const rh = h * 0.45;
  const r = [iso(x + w, y, 0), iso(x + w, y + d, 0), iso(x + w, y + d, rh * 0.5), iso(x + w, y + d * 0.6, rh), iso(x + w, y + d * 0.3, rh * 0.7), iso(x + w, y, rh * 1.1)];
  const l = [iso(x, y + d, 0), iso(x + w, y + d, 0), iso(x + w, y + d, rh * 0.5), iso(x + w * 0.55, y + d, rh * 0.85), iso(x + w * 0.25, y + d, rh * 0.4), iso(x, y + d, rh * 0.9)];
  const [bx, by] = iso(x + w * 0.5, y + d, rh * 0.4);
  return (
    <g>
      <Shadow x={x} y={y} w={w} d={d} />
      <Tile x={x} y={y} w={w} d={d} color="#8f8578" />
      <polygon points={pts(l)} fill={shade(wall, -0.2)} stroke="rgba(0,0,0,0.35)" strokeWidth="0.8" />
      <polygon points={pts(r)} fill={wall} stroke="rgba(0,0,0,0.35)" strokeWidth="0.8" />
      <line x1={bx - 14} y1={by - 4} x2={bx + 12} y2={by + 6} stroke="#7a5536" strokeWidth="3.5" />
      <line x1={bx - 12} y1={by + 6} x2={bx + 14} y2={by - 6} stroke="#7a5536" strokeWidth="3.5" />
      <Rubble x={x + w - 0.6} y={y + d - 0.2} w={1.4} d={1} />
    </g>
  );
}

// ─── Готовые объекты ───

function Building({ x, y, w = 3, d = 3, floors = 2, roof = 'gable', v }: PropSpec & { v: number }) {
  const st = BUILDING_STYLES[v] ?? BUILDING_STYLES[0];
  const h = floors * 26;
  return (
    <g>
      <Shadow x={x} y={y} w={w} d={d} k={1.2} />
      <Box x={x} y={y} w={w} d={d} h={6} color="#9b9184" />
      <Box x={x} y={y} w={w} d={d} h={h - 6} z={6} color={st.wall} />
      <Windows x={x} y={y} w={w} d={d} h={h - 6} z={6} floors={floors} frame={st.trim} />
      <Door x={x} y={y} w={w} d={d} at={0.3} color={st.door} h={18} />
      {roof === 'gable' && <GableRoof x={x} y={y} w={w} d={d} z={h} rh={22 + d * 4} color={st.roof} axis={w >= d ? 'x' : 'y'} />}
      {roof === 'hip' && <HipRoof x={x} y={y} w={w} d={d} z={h} rh={20 + Math.min(w, d) * 4} color={st.roof} />}
      {roof === 'flat' && <FlatRoof x={x} y={y} w={w} d={d} z={h} color={st.roof} />}
    </g>
  );
}

function Lighthouse({ x, y, v, lit }: { x: number; y: number; v: number; lit?: string }) {
  const st = BUILDING_STYLES[v] ?? BUILDING_STYLES[0];
  const stripe = st.roof;
  const [cx, cy] = iso(x, y);
  return (
    <g>
      <ellipse cx={cx + 20} cy={cy + 8} rx={40} ry={16} fill="rgba(30,40,30,0.2)" />
      <Cylinder x={x} y={y} r={0.9} h={16} color="#9b9184" />
      <Cylinder x={x} y={y} r={0.7} h={34} z={16} color="#f6f1e7" />
      <Cylinder x={x} y={y} r={0.66} h={30} z={50} color={stripe} />
      <Cylinder x={x} y={y} r={0.62} h={30} z={80} color="#f6f1e7" />
      <Cylinder x={x} y={y} r={0.8} h={5} z={110} color="#3b3f46" />
      <Cylinder x={x} y={y} r={0.5} h={18} z={115} color={lit ?? '#5a6b78'} top={lit ? '#fff6cc' : '#7d8e9a'} />
      <polygon points={pts([[cx - 18, cy - 133], [cx + 18, cy - 133], [cx, cy - 150]])} fill={stripe} stroke="rgba(0,0,0,0.3)" />
      {lit && (
        <g className="beam">
          <polygon points={`${cx},${cy - 124} ${cx + 160},${cy - 160} ${cx + 160},${cy - 96}`} fill={lit} opacity="0.28" />
          <polygon points={`${cx},${cy - 124} ${cx - 160},${cy - 150} ${cx - 160},${cy - 104}`} fill={lit} opacity="0.18" />
          <circle cx={cx} cy={cy - 124} r="16" fill={lit} opacity="0.5" />
        </g>
      )}
    </g>
  );
}

function Pier({ x, y, w = 1.6, d = 6, v }: PropSpec & { v: number }) {
  const c = col('pier', v);
  const posts: ReactNode[] = [];
  for (let i = 0; i <= d; i += 1.5) {
    for (const px of [x, x + w]) {
      const [a, b] = iso(px, y + i);
      posts.push(<rect key={`${px}-${i}`} x={a - 2.5} y={b - 6} width="5" height="16" fill={shade(c, -0.35)} />);
    }
  }
  const planks: ReactNode[] = [];
  for (let i = 0; i < d * 3; i++) {
    planks.push(<line key={i} x1={iso(x, y + i / 3, 6)[0]} y1={iso(x, y + i / 3, 6)[1]} x2={iso(x + w, y + i / 3, 6)[0]} y2={iso(x + w, y + i / 3, 6)[1]} stroke={shade(c, -0.25)} strokeWidth="0.7" />);
  }
  return (
    <g>
      {posts}
      <Box x={x} y={y} w={w} d={d} h={4} z={4} color={c} top={shade(c, 0.18)} />
      {planks}
    </g>
  );
}

function Bridge({ x, y, w = 6, d = 1.6, v }: PropSpec & { v: number }) {
  const c = col('bridge', v);
  return (
    <g>
      <Box x={x} y={y} w={w} d={d} h={6} z={16} color={c} />
      {[0.15, 0.5, 0.85].map((t, i) => {
        const [px, py] = iso(x + w * t, y + d, 0);
        return <rect key={i} x={px - 5} y={py - 16} width="10" height="18" fill={shade(c, -0.25)} />;
      })}
      <Box x={x} y={y} w={w} d={0.15} h={8} z={22} color={shade(c, -0.1)} />
      <Box x={x} y={y + d - 0.15} w={w} d={0.15} h={8} z={22} color={shade(c, -0.1)} />
    </g>
  );
}

function Boat({ x, y, v, big }: { x: number; y: number; v: number; big?: boolean }) {
  const c = col('boat', v);
  const s = big ? 1.8 : 1;
  const [cx, cy] = iso(x, y);
  return (
    <g className="bob">
      <ellipse cx={cx} cy={cy + 4} rx={34 * s} ry={8 * s} fill="rgba(0,40,60,0.2)" />
      <path d={`M${cx - 30 * s} ${cy - 8 * s} L${cx + 30 * s} ${cy - 22 * s} L${cx + 22 * s} ${cy - 4 * s} L${cx - 22 * s} ${cy + 6 * s} Z`} fill={c} stroke="rgba(0,0,0,0.3)" />
      <path d={`M${cx - 30 * s} ${cy - 8 * s} L${cx + 30 * s} ${cy - 22 * s} L${cx + 28 * s} ${cy - 26 * s} L${cx - 28 * s} ${cy - 12 * s} Z`} fill="#ffffff" />
      {big ? (
        <g>
          <rect x={cx - 14 * s} y={cy - 34 * s} width={22 * s} height={14 * s} fill="#f6f1e7" stroke="rgba(0,0,0,0.3)" />
          <rect x={cx - 10 * s} y={cy - 30 * s} width={14 * s} height={4 * s} fill="#8fc6e0" />
          <rect x={cx + 2 * s} y={cy - 46 * s} width={6 * s} height={12 * s} fill={shade(c, -0.2)} />
        </g>
      ) : (
        <g>
          <line x1={cx} y1={cy - 14} x2={cx} y2={cy - 56} stroke="#6b4a2c" strokeWidth="2.5" />
          <polygon points={`${cx + 2},${cy - 54} ${cx + 2},${cy - 18} ${cx + 26},${cy - 22}`} fill="#fbf7ee" stroke="rgba(0,0,0,0.2)" />
          <polygon points={`${cx - 2},${cy - 50} ${cx - 2},${cy - 16} ${cx - 18},${cy - 14}`} fill="#efe8da" stroke="rgba(0,0,0,0.2)" />
        </g>
      )}
    </g>
  );
}

function Lamp({ x, y, v }: { x: number; y: number; v: number }) {
  const c = col('lamp', v);
  const [cx, cy] = iso(x, y);
  return (
    <g>
      <rect x={cx - 1.6} y={cy - 40} width="3.2" height="40" fill={c} />
      <rect x={cx - 5} y={cy - 50} width="10" height="11" rx="2" fill="#ffe39a" stroke={c} strokeWidth="2" />
      <circle cx={cx} cy={cy - 45} r="13" fill="#ffe39a" opacity="0.25" />
    </g>
  );
}

function Flag({ x, y, v }: { x: number; y: number; v: number }) {
  const c = col('flag', v);
  const [cx, cy] = iso(x, y);
  return (
    <g>
      <rect x={cx - 1.5} y={cy - 62} width="3" height="62" fill="#d8d8d8" stroke="rgba(0,0,0,0.25)" strokeWidth="0.5" />
      <path className="wave" d={`M${cx + 1.5} ${cy - 60} q12 -4 24 0 t20 0 v14 q-10 -4 -20 0 t-24 0 Z`} fill={c} stroke="rgba(0,0,0,0.2)" />
    </g>
  );
}

function Statue({ x, y, v }: { x: number; y: number; v: number }) {
  const c = col('statue', v);
  const [cx, cy] = iso(x + 0.5, y + 0.5, 22);
  return (
    <g>
      <Shadow x={x} y={y} w={1} d={1} />
      <Box x={x} y={y} w={1} d={1} h={22} color={shade(c, -0.1)} />
      <ellipse cx={cx} cy={cy - 14} rx="7" ry="14" fill={c} stroke="rgba(0,0,0,0.25)" />
      <circle cx={cx} cy={cy - 32} r="6" fill={c} stroke="rgba(0,0,0,0.25)" />
      <line x1={cx + 5} y1={cy - 22} x2={cx + 14} y2={cy - 34} stroke={c} strokeWidth="4" strokeLinecap="round" />
    </g>
  );
}

function Fountain({ x, y, v }: { x: number; y: number; v: number }) {
  const c = col('fountain', v);
  const [cx, cy] = iso(x, y);
  return (
    <g>
      <Cylinder x={x} y={y} r={1.4} h={10} color={c} top="#7fc8dc" />
      <Cylinder x={x} y={y} r={0.25} h={22} z={10} color={shade(c, -0.1)} />
      <Cylinder x={x} y={y} r={0.6} h={4} z={30} color={c} top="#9fd8e8" />
      <g className="spray" fill="none" stroke="#bfe9f5" strokeWidth="2" strokeLinecap="round">
        <path d={`M${cx} ${cy - 36} q-14 -18 -26 10`} />
        <path d={`M${cx} ${cy - 36} q14 -18 26 10`} />
        <path d={`M${cx} ${cy - 36} v-14`} />
      </g>
    </g>
  );
}

function Gazebo({ x, y, v }: { x: number; y: number; v: number }) {
  const c = col('gazebo', v);
  const posts = [[x, y], [x + 2, y], [x + 2, y + 2], [x, y + 2]] as const;
  return (
    <g>
      <Shadow x={x} y={y} w={2} d={2} />
      <Tile x={x} y={y} w={2} d={2} color="#d9c7a4" />
      {posts.map(([px, py], i) => {
        const [a, b] = iso(px, py);
        return <rect key={i} x={a - 2} y={b - 30} width="4" height="30" fill="#f4eee2" stroke="rgba(0,0,0,0.25)" strokeWidth="0.5" />;
      })}
      <HipRoof x={x} y={y} w={2} d={2} z={30} rh={22} color={c} over={0.3} />
    </g>
  );
}

function Tents({ x, y, w = 3 }: { x: number; y: number; w?: number; v: number }) {
  const cs = ['#d9534f', '#f2c12e', '#3d7cc9', '#3f9b5a'];
  return (
    <g>
      {Array.from({ length: w }, (_, i) => (
        <g key={i}>
          <Box x={x + i * 1.1} y={y} w={0.9} d={0.9} h={10} color="#c8a272" />
          <GableRoof x={x + i * 1.1} y={y} w={0.9} d={0.9} z={18} rh={10} color={cs[i % cs.length]} axis="y" over={0.1} />
          {[0, 0.9].map((dx, k) => { const [a, b] = iso(x + i * 1.1 + dx, y + 0.9); return <rect key={k} x={a - 1} y={b - 18} width="2" height="18" fill="#6b4a2c" />; })}
        </g>
      ))}
    </g>
  );
}

function Crane({ x, y, v }: { x: number; y: number; v: number }) {
  const c = v === 0 ? '#f2b134' : v === 1 ? '#d9534f' : '#3d7cc9';
  const [cx, cy] = iso(x, y);
  const lattice: ReactNode[] = [];
  for (let i = 0; i < 10; i++) lattice.push(<line key={i} x1={cx - 4} y1={cy - i * 12} x2={cx + 4} y2={cy - (i + 1) * 12} stroke={shade(c, -0.3)} strokeWidth="1" />);
  return (
    <g>
      <Box x={x - 0.5} y={y - 0.5} w={1} d={1} h={8} color="#8c949c" />
      <rect x={cx - 4} y={cy - 128} width="8" height="128" fill={c} />
      {lattice}
      <rect x={cx - 36} y={cy - 134} width="120" height="7" fill={c} stroke={shade(c, -0.3)} />
      <rect x={cx - 40} y={cy - 140} width="16" height="14" fill="#8c949c" />
      <rect x={cx - 6} y={cy - 146} width="14" height="12" fill="#8fc6e0" stroke={shade(c, -0.3)} />
      <line x1={cx + 70} y1={cy - 128} x2={cx + 70} y2={cy - 70} stroke="#333" strokeWidth="1.2" />
      <rect x={cx + 64} y={cy - 70} width="12" height="8" fill="#b58a5a" />
    </g>
  );
}

function Truck({ x, y, v }: { x: number; y: number; v: number }) {
  const c = col('truck', v);
  return (
    <g>
      <Shadow x={x} y={y} w={2.6} d={1.1} />
      <Box x={x} y={y} w={1.7} d={1} h={22} z={6} color="#e9e4da" />
      <Box x={x + 1.75} y={y + 0.05} w={0.85} d={0.9} h={18} z={6} color={c} />
      <polygon points={pts([iso(x + 2.6, y + 0.15, 14), iso(x + 2.6, y + 0.85, 14), iso(x + 2.6, y + 0.85, 22), iso(x + 2.6, y + 0.15, 22)])} fill="#8fc6e0" />
      {[0.4, 1.4, 2.2].map((t, i) => { const [a, b] = iso(x + t, y + 1); return <ellipse key={i} cx={a} cy={b - 4} rx="5" ry="5" fill="#2b2b2b" />; })}
    </g>
  );
}

function Carousel({ x, y, v }: { x: number; y: number; v: number }) {
  const c = col('carousel', v);
  const [cx, cy] = iso(x, y);
  return (
    <g>
      <Cylinder x={x} y={y} r={1.3} h={6} color="#e9e4da" />
      {[-30, -10, 10, 30].map((dx, i) => <rect key={i} x={cx + dx - 1} y={cy - 36} width="2" height="32" fill="#d8c08a" />)}
      <path d={`M${cx - 44} ${cy - 34} L${cx} ${cy - 62} L${cx + 44} ${cy - 34} Q${cx} ${cy - 22} ${cx - 44} ${cy - 34} Z`} fill={c} stroke="rgba(0,0,0,0.25)" />
      <path d={`M${cx - 44} ${cy - 34} Q${cx} ${cy - 22} ${cx + 44} ${cy - 34}`} fill="none" stroke="#fff" strokeWidth="3" strokeDasharray="6 6" />
      <circle cx={cx} cy={cy - 64} r="4" fill="#f2c12e" />
    </g>
  );
}

function Playset({ x, y, v }: { x: number; y: number; v: number }) {
  const c = col('playset', v);
  return (
    <g>
      <Shadow x={x} y={y} w={2} d={1.4} />
      <Box x={x} y={y} w={1} d={1} h={26} color="#c89f74" />
      <GableRoof x={x} y={y} w={1} d={1} z={26} rh={12} color={c} axis="y" />
      <polygon points={pts([iso(x + 1, y + 0.2, 20), iso(x + 1, y + 0.8, 20), iso(x + 2.4, y + 0.8, 0), iso(x + 2.4, y + 0.2, 0)])} fill={shade(c, 0.15)} stroke="rgba(0,0,0,0.25)" />
    </g>
  );
}

function Stage({ x, y, v }: { x: number; y: number; v: number }) {
  const c = col('stage', v);
  return (
    <g>
      <Shadow x={x} y={y} w={3} d={2} />
      <Box x={x} y={y} w={3} d={2} h={10} color="#8e6a48" />
      <Box x={x} y={y} w={3} d={0.3} h={40} z={10} color={shade(c, -0.25)} />
      <Box x={x} y={y} w={3} d={2} h={4} z={50} color={c} />
    </g>
  );
}

function Kiosk({ x, y, v }: { x: number; y: number; v: number }) {
  const c = col('kiosk', v);
  return (
    <g>
      <Shadow x={x} y={y} w={1.4} d={1.2} />
      <Box x={x} y={y} w={1.4} d={1.2} h={22} color="#f1e7d2" />
      <polygon points={pts([iso(x, y + 1.2, 22), iso(x + 1.4, y + 1.2, 22), iso(x + 1.4, y + 1.6, 16), iso(x, y + 1.6, 16)])} fill={c} stroke="rgba(0,0,0,0.2)" />
      <polygon points={pts([iso(x + 1.4, y, 22), iso(x + 1.4, y + 1.2, 22), iso(x + 1.8, y + 1.2, 16), iso(x + 1.8, y, 16)])} fill={shade(c, 0.15)} stroke="rgba(0,0,0,0.2)" />
      <FlatRoof x={x} y={y} w={1.4} d={1.2} z={22} color={shade(c, -0.2)} />
    </g>
  );
}

function Telescope({ x, y, v }: { x: number; y: number; v: number }) {
  const c = col('telescope', v);
  return (
    <g>
      <Shadow x={x} y={y} w={1.6} d={1.6} />
      <Cylinder x={x + 0.8} y={y + 0.8} r={0.8} h={34} color="#e9e4da" />
      <path d={`M${iso(x + 0.8, y + 0.8, 34)[0] - 22} ${iso(x + 0.8, y + 0.8, 34)[1]} a22 14 0 0 1 44 0 Z`} fill={c} stroke="rgba(0,0,0,0.3)" />
      <line x1={iso(x + 0.8, y + 0.8, 44)[0]} y1={iso(x + 0.8, y + 0.8, 44)[1]} x2={iso(x + 0.8, y + 0.8, 44)[0] + 22} y2={iso(x + 0.8, y + 0.8, 44)[1] - 14} stroke={shade(c, -0.3)} strokeWidth="5" strokeLinecap="round" />
    </g>
  );
}

function Small({ kind, x, y, v }: { kind: PropKind; x: number; y: number; v: number }): ReactNode {
  const c = col(kind, v);
  const [cx, cy] = iso(x, y);
  switch (kind) {
    case 'flowerbed':
    case 'planters':
      return (
        <g>
          <Box x={x} y={y} w={kind === 'planters' ? 0.8 : 2} d={kind === 'planters' ? 0.8 : 1} h={6} color="#8e6a48" top="#6b4a2c" />
          {Array.from({ length: kind === 'planters' ? 6 : 14 }, (_, i) => {
            const [a, b] = iso(x + 0.15 + ((i * 0.37) % (kind === 'planters' ? 0.6 : 1.7)), y + 0.15 + ((i * 0.53) % (kind === 'planters' ? 0.6 : 0.7)), 6);
            return (
              <g key={i}>
                <line x1={a} y1={b} x2={a} y2={b - 8} stroke="#4f9a52" strokeWidth="1.5" />
                <circle cx={a} cy={b - 9} r="3.3" fill={c} stroke="rgba(0,0,0,0.15)" strokeWidth="0.5" />
              </g>
            );
          })}
        </g>
      );
    case 'bench':
      return (
        <g>
          <Box x={x} y={y} w={1.5} d={0.5} h={3} z={7} color={c} />
          <Box x={x} y={y} w={1.5} d={0.12} h={10} z={10} color={c} />
          {[0.1, 1.3].map((t, i) => { const [a, b] = iso(x + t, y + 0.5); return <rect key={i} x={a - 1.5} y={b - 8} width="3" height="8" fill="#3b3f46" />; })}
        </g>
      );
    case 'fence':
      return (
        <g>
          {Array.from({ length: 9 }, (_, i) => { const [a, b] = iso(x + i * 0.5, y); return <rect key={i} x={a - 2} y={b - 18} width="4" height="18" fill={c} stroke="rgba(0,0,0,0.25)" strokeWidth="0.5" />; })}
          <line x1={iso(x, y)[0]} y1={iso(x, y)[1] - 12} x2={iso(x + 4, y)[0]} y2={iso(x + 4, y)[1] - 12} stroke={shade(c, -0.25)} strokeWidth="3" />
          <line x1={iso(x, y)[0]} y1={iso(x, y)[1] - 5} x2={iso(x + 4, y)[0]} y2={iso(x + 4, y)[1] - 5} stroke={shade(c, -0.25)} strokeWidth="3" />
        </g>
      );
    case 'barrels':
      return <g>{[[0, 0], [0.7, 0.1], [0.3, 0.6]].map(([dx, dy], i) => <Cylinder key={i} x={x + dx} y={y + dy} r={0.3} h={16} color={i === 1 ? shade(c, -0.1) : '#8e6a48'} top="#6b4a2c" />)}</g>;
    case 'crates':
      return <g><Box x={x} y={y} w={0.8} d={0.8} h={16} color={c} /><Box x={x + 0.9} y={y + 0.1} w={0.7} d={0.7} h={13} color={shade(c, 0.1)} /><Box x={x + 0.2} y={y + 0.15} w={0.6} d={0.6} h={12} z={16} color={shade(c, -0.05)} /></g>;
    case 'nets':
      return (
        <g>
          {[0, 1.6].map((t, i) => { const [a, b] = iso(x + t, y); return <rect key={i} x={a - 2} y={b - 30} width="4" height="30" fill={c} />; })}
          <polygon points={pts([iso(x, y, 28), iso(x + 1.6, y, 28), iso(x + 1.6, y, 6), iso(x, y, 6)])} fill="url(#net)" stroke={shade(c, -0.2)} />
        </g>
      );
    case 'buoy':
      return (
        <g className="bob">
          <ellipse cx={cx} cy={cy - 6} rx="12" ry="6" fill="none" stroke={c} strokeWidth="5" />
          <ellipse cx={cx} cy={cy - 6} rx="12" ry="6" fill="none" stroke="#fff" strokeWidth="5" strokeDasharray="6 6" />
        </g>
      );
    case 'sandbox':
      return <g><Box x={x} y={y} w={2} d={2} h={5} color={c} top="#f0dc9e" /><circle cx={iso(x + 1, y + 1, 5)[0]} cy={iso(x + 1, y + 1, 5)[1] - 5} r="6" fill="#e9cf87" /></g>;
    case 'court':
      return (
        <g>
          <Tile x={x} y={y} w={4} d={3} color={c} stroke="#ffffff" />
          <Tile x={x + 0.3} y={y + 0.3} w={3.4} d={2.4} color="none" stroke="#ffffff" />
          <line x1={iso(x + 2, y + 0.3)[0]} y1={iso(x + 2, y + 0.3)[1]} x2={iso(x + 2, y + 2.7)[0]} y2={iso(x + 2, y + 2.7)[1]} stroke="#fff" strokeWidth="1.5" />
        </g>
      );
    case 'hatch':
      return <g><Box x={x} y={y} w={1.2} d={1.2} h={6} color="#7d8b6a" /><polygon points={pts([iso(x + 0.2, y + 0.2, 6), iso(x + 1, y + 0.2, 6), iso(x + 1, y + 1, 14), iso(x + 0.2, y + 1, 14)])} fill={c} stroke="rgba(0,0,0,0.35)" /></g>;
    default:
      return null;
  }
}

/** Нарисовать объект. state: broken — до задачи, built — готово (с дизайном v). */
export function Prop({ spec, v, state }: { spec: PropSpec; v: number; state: 'broken' | 'built' }) {
  const { kind, x, y, w = 1, d = 1 } = spec;
  const water = kind === 'boat' || kind === 'buoy' || kind === 'pier' || kind === 'bridge';
  if (state === 'broken') {
    if (kind === 'building') return <Ruin x={x} y={y} w={w} d={d} h={(spec.floors ?? 2) * 26} />;
    if (kind === 'lighthouse') {
      return <g><Cylinder x={x} y={y} r={0.9} h={16} color="#7f776e" /><Cylinder x={x} y={y} r={0.7} h={30} z={16} color="#a39b90" /><Rubble x={x + 0.6} y={y + 0.4} w={1.4} d={1} /></g>;
    }
    if (kind === 'beacon') return null;
    if (kind === 'clear' || kind === 'plaza') return <Rubble x={x} y={y} w={w} d={d} />;
    if (water) {
      const [cx, cy] = iso(x, y);
      return (
        <g className="bob" opacity="0.9">
          <line x1={cx - 20} y1={cy - 2} x2={cx + 6} y2={cy - 10} stroke="#7a5536" strokeWidth="5" strokeLinecap="round" />
          <line x1={cx - 4} y1={cy + 6} x2={cx + 24} y2={cy} stroke="#8e6a48" strokeWidth="4" strokeLinecap="round" />
          {kind === 'pier' && [0, 1.5, 3].map((t, i) => { const [a, b] = iso(x, y + t); return <rect key={i} x={a - 2.5} y={b - 8} width="5" height="12" fill="#5a3f28" />; })}
        </g>
      );
    }
    return <Site x={x} y={y} w={Math.max(1, Math.min(w, 2))} d={Math.max(1, Math.min(d, 2))} />;
  }
  switch (kind) {
    case 'clear': return null;
    case 'plaza': {
      const c = col('plaza', v);
      const tiles: ReactNode[] = [];
      for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) tiles.push(<Tile key={`${i}-${j}`} x={x + i} y={y + j} w={1} d={1} color={(i + j) % 2 ? c : shade(c, -0.08)} stroke="rgba(0,0,0,0.08)" />);
      return <g>{tiles}</g>;
    }
    case 'building': return <Building {...spec} v={v} />;
    case 'lighthouse': return <Lighthouse x={x} y={y} v={v} lit={spec.lit !== undefined ? col('beacon', spec.lit) : undefined} />;
    case 'beacon': return <Lighthouse x={x} y={y} v={0} lit={col('beacon', v)} />;
    case 'pier': return <Pier {...spec} v={v} />;
    case 'bridge': return <Bridge {...spec} v={v} />;
    case 'boat': return <Boat x={x} y={y} v={v} big={(spec.w ?? 1) > 1} />;
    case 'lamp': return <Lamp x={x} y={y} v={v} />;
    case 'flag': return <Flag x={x} y={y} v={v} />;
    case 'statue': return <Statue x={x} y={y} v={v} />;
    case 'fountain': return <Fountain x={x} y={y} v={v} />;
    case 'gazebo': return <Gazebo x={x} y={y} v={v} />;
    case 'tents': return <Tents x={x} y={y} v={v} />;
    case 'crane': return <Crane x={x} y={y} v={v} />;
    case 'truck': return <Truck x={x} y={y} v={v} />;
    case 'carousel': return <Carousel x={x} y={y} v={v} />;
    case 'playset': return <Playset x={x} y={y} v={v} />;
    case 'stage': return <Stage x={x} y={y} v={v} />;
    case 'kiosk': return <Kiosk x={x} y={y} v={v} />;
    case 'telescope': return <Telescope x={x} y={y} v={v} />;
    case 'grove': {
      const k = PALETTES.trees.c[v] as 'leaf' | 'pine' | 'palm';
      return <g>{[[0, 0], [1.2, 0.4], [0.4, 1.3]].map(([dx, dy], i) => <Tree key={i} x={x + dx} y={y + dy} kind={k} s={1.1} />)}</g>;
    }
    case 'fruit': return <Tree x={x} y={y} kind="fruit" s={1.25} fruit={col('fruit', v)} />;
    default: return <>{Small({ kind, x, y, v })}</>;
  }
}

/** Центр объекта на экране (для камеры и меток). */
export function propAnchor(spec: PropSpec): [number, number] {
  const [x, y] = iso(spec.x + (spec.w ?? 1) / 2, spec.y + (spec.d ?? 1) / 2);
  const tall = spec.kind === 'building' ? (spec.floors ?? 2) * 26 + 20 : spec.kind === 'lighthouse' || spec.kind === 'beacon' ? 120 : spec.kind === 'crane' ? 100 : 20;
  return [x, y - tall];
}
