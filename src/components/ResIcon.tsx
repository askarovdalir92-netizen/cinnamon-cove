import { CHAINS, RES_MAX_LEVEL } from '../game/config';
import type { ChainId, ResId } from '../game/types';
import { Icon } from '../icons/Icon';

// Иконки ресурсов из сундука: чем выше уровень — тем больше добра.
// Монеты: 1 → 2 → 3 монеты → мешок. Алмазы: 1 → 2 → 3 → корона. Эликсир энергии: пробирка → 2 → колба → батарейка.

export const RES_ICONS: Record<Exclude<ResId, 'parts'>, string[][]> = {
  coins: [['🪙'], ['🪙', '🪙'], ['🪙', '🪙', '🪙'], ['💰']],
  gems: [['💎'], ['💎', '💎'], ['💎', '💎', '💎'], ['👑']],
  elixir: [['🧪'], ['🧪', '🧪'], ['⚗️'], ['🔋']],
};

/** Главная иконка ресурса (для счётчиков и подписей). */
export const RES_MAIN: Record<Exclude<ResId, 'parts'>, string> = { coins: '🪙', gems: '💎', elixir: '⚡' };

const LAYOUT: Record<number, { x: number; y: number; s: number }[]> = {
  1: [{ x: 50, y: 50, s: 78 }],
  2: [{ x: 38, y: 58, s: 62 }, { x: 62, y: 42, s: 62 }],
  3: [{ x: 32, y: 62, s: 52 }, { x: 68, y: 62, s: 52 }, { x: 50, y: 36, s: 56 }],
};

export function ResIcon({ res, level }: { res: Exclude<ResId, 'parts'>; level: number }) {
  const list = RES_ICONS[res][level - 1] ?? RES_ICONS[res][0];
  const pos = LAYOUT[list.length];
  return (
    <span className={`res-stack ${level >= RES_MAX_LEVEL ? 'max' : ''}`}>
      {list.map((e, i) => (
        <span key={i} className="res-item" style={{ left: `${pos[i].x}%`, top: `${pos[i].y}%`, width: `${pos[i].s}%`, height: `${pos[i].s}%` }}>
          <Icon e={e} />
        </span>
      ))}
    </span>
  );
}

/** Детали: силуэт инструмента 1-го уровня проявляется по мере сборки + кольцо прогресса из 4 частей. */
export function PartsIcon({ chain, level }: { chain: ChainId; level: number }) {
  const icon = CHAINS[chain].generators[0].icon;
  const arcs = Array.from({ length: RES_MAX_LEVEL }, (_, i) => {
    const a0 = (i / 4) * 2 * Math.PI - Math.PI / 2 + 0.14;
    const a1 = ((i + 1) / 4) * 2 * Math.PI - Math.PI / 2 - 0.14;
    const r = 21;
    const p = (a: number) => `${24 + r * Math.cos(a)} ${24 + r * Math.sin(a)}`;
    return <path key={i} d={`M${p(a0)} A${r} ${r} 0 0 1 ${p(a1)}`} stroke={i < level ? 'url(#partsGrad)' : 'rgba(0,0,0,0.12)'} strokeWidth="3.6" fill="none" strokeLinecap="round" />;
  });
  return (
    <span className="parts-icon" style={{ ['--done' as string]: level / RES_MAX_LEVEL }}>
      <span className="parts-tool"><Icon e={icon} /></span>
      <svg viewBox="0 0 48 48" aria-hidden="true">
        <defs>
          <linearGradient id="partsGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#ffd24a" />
            <stop offset="1" stopColor="#ff8a3d" />
          </linearGradient>
        </defs>
        {arcs}
      </svg>
      <span className="parts-badge"><Icon e="🔩" /></span>
    </span>
  );
}
