import { CHAINS, RES_MAX_LEVEL } from '../game/config';
import type { ChainId, ResId } from '../game/types';

// Иконки ресурсов из сундука. Логика простая: чем выше уровень, тем больше добра на картинке.
// Монеты: 1 монета → 2 монеты → стопка → мешок.
// Алмазы: 1 алмаз → 2 алмаза → россыпь → шкатулка.
// Эликсир: пробирка → колба → бутыль → бочонок (везде зелёная жидкость с молнией = энергия).
// Детали: силуэт инструмента своей цепочки собирается по четвертям, на 4/4 — готовый инструмент.

const GOLD = '#ffcf33', GOLD_D = '#d99a00', GOLD_L = '#fff3b0';
const GEM = '#5ec8f2', GEM_D = '#2a8cc4', GEM_L = '#d6f4ff';
const LIQ = '#5fd16b', LIQ_D = '#2f9a3e', GLASS = '#eaf6ff', GLASS_D = '#9bbfd6';

const coin = (cx: number, cy: number, r = 9, k = 0) => (
  <g key={k}>
    <circle cx={cx} cy={cy} r={r} fill={GOLD_D} />
    <circle cx={cx} cy={cy - 0.8} r={r - 1.4} fill={GOLD} />
    <circle cx={cx} cy={cy - 0.8} r={r - 4} fill="none" stroke={GOLD_D} strokeWidth="1.2" />
    <path d={`M${cx - r / 2.4} ${cy - r / 2.2}a${r / 2} ${r / 2} 0 0 1 ${r / 2.2} -${r / 6}`} stroke={GOLD_L} strokeWidth="1.4" fill="none" strokeLinecap="round" />
  </g>
);

const flatCoin = (cx: number, cy: number, k: number) => (
  <g key={k}>
    <ellipse cx={cx} cy={cy + 2} rx="11" ry="4" fill={GOLD_D} />
    <ellipse cx={cx} cy={cy} rx="11" ry="4" fill={GOLD} stroke={GOLD_D} strokeWidth="0.8" />
  </g>
);

const gem = (cx: number, cy: number, s = 1, k = 0) => (
  <g key={k} transform={`translate(${cx} ${cy}) scale(${s})`}>
    <polygon points="-9,-3 -5,-8 5,-8 9,-3 0,9" fill={GEM} stroke={GEM_D} strokeWidth="1.2" strokeLinejoin="round" />
    <polygon points="-9,-3 9,-3 0,9" fill={GEM_D} opacity="0.35" />
    <polygon points="-5,-8 -2,-3 2,-3 5,-8" fill={GEM_L} opacity="0.8" />
  </g>
);

const bolt = (cx: number, cy: number, s = 1) => (
  <path transform={`translate(${cx} ${cy}) scale(${s})`} d="M1.5 -6 L-3.5 1 L0 1 L-1.5 6 L3.5 -1 L0 -1 Z" fill="#fffbe0" stroke={LIQ_D} strokeWidth="0.6" />
);

function Coins({ level }: { level: number }) {
  if (level === 1) return <>{coin(24, 25, 12)}</>;
  if (level === 2) return <>{coin(18, 27, 11, 1)}{coin(30, 22, 11, 2)}</>;
  if (level === 3) {
    return (
      <>
        {[0, 1, 2, 3, 4].map((i) => flatCoin(17, 38 - i * 5, i))}
        {coin(32, 29, 10, 9)}
      </>
    );
  }
  return (
    <>
      <path d="M14 18 Q10 40 16 43 L32 43 Q38 40 34 18 Z" fill="#b97a3c" stroke="#7a4b1e" strokeWidth="1.4" />
      <path d="M17 18 Q24 12 31 18" fill="#8c5a2b" stroke="#7a4b1e" strokeWidth="1.4" />
      <rect x="15" y="16" width="18" height="4" rx="2" fill="#7a4b1e" />
      <circle cx="24" cy="31" r="6.5" fill={GOLD} stroke={GOLD_D} strokeWidth="1.2" />
      <text x="24" y="34.5" textAnchor="middle" fontSize="9" fontWeight="900" fill={GOLD_D}>$</text>
      {coin(10, 40, 6, 7)}
      {coin(39, 40, 6, 8)}
    </>
  );
}

function Gems({ level }: { level: number }) {
  if (level === 1) return <>{gem(24, 25, 1.4)}</>;
  if (level === 2) return <>{gem(17, 27, 1.15, 1)}{gem(31, 22, 1.15, 2)}</>;
  if (level === 3) return <>{gem(14, 30, 1, 1)}{gem(34, 30, 1, 2)}{gem(24, 21, 1.25, 3)}</>;
  return (
    <>
      <rect x="9" y="26" width="30" height="16" rx="3" fill="#8e4fb8" stroke="#5b2d7a" strokeWidth="1.4" />
      <rect x="9" y="26" width="30" height="4" fill="#6d3a92" />
      <rect x="21" y="30" width="6" height="6" rx="1" fill={GOLD} stroke={GOLD_D} />
      {gem(16, 21, 0.85, 1)}
      {gem(32, 21, 0.85, 2)}
      {gem(24, 16, 1.1, 3)}
    </>
  );
}

function Elixir({ level }: { level: number }) {
  if (level === 1) {
    return (
      <>
        <rect x="19" y="8" width="10" height="4" rx="1.5" fill="#b07a4a" />
        <path d="M20 12 V36 a4 4 0 0 0 8 0 V12 Z" fill={GLASS} stroke={GLASS_D} strokeWidth="1.3" />
        <path d="M20.7 22 V36 a3.3 3.3 0 0 0 6.6 0 V22 Z" fill={LIQ} />
        {bolt(24, 31, 0.9)}
      </>
    );
  }
  if (level === 2) {
    return (
      <>
        <rect x="20" y="6" width="8" height="4" rx="1.5" fill="#b07a4a" />
        <path d="M21 10 V19 A12 12 0 1 0 27 19 V10 Z" fill={GLASS} stroke={GLASS_D} strokeWidth="1.3" />
        <path d="M13.5 30 A10.5 10.5 0 0 0 34.5 30 Z" fill={LIQ} />
        {bolt(24, 34, 1.1)}
      </>
    );
  }
  if (level === 3) {
    return (
      <>
        <rect x="19" y="4" width="10" height="5" rx="1.5" fill="#b07a4a" />
        <path d="M20 9 V14 Q12 17 12 24 V40 Q12 44 16 44 H32 Q36 44 36 40 V24 Q36 17 28 14 V9 Z" fill={GLASS} stroke={GLASS_D} strokeWidth="1.3" />
        <path d="M13 26 V40 Q13 43 16 43 H32 Q35 43 35 40 V26 Z" fill={LIQ} />
        {bolt(24, 34, 1.4)}
      </>
    );
  }
  return (
    <>
      <path d="M10 14 Q8 26 10 40 Q24 45 38 40 Q40 26 38 14 Q24 9 10 14 Z" fill="#a8693a" stroke="#6e4220" strokeWidth="1.4" />
      <path d="M9.4 21 Q24 25 38.6 21 M9.4 33 Q24 37 38.6 33" stroke="#6e4220" strokeWidth="2.2" fill="none" />
      <ellipse cx="24" cy="14" rx="14" ry="4" fill={LIQ} stroke="#6e4220" strokeWidth="1.4" />
      <circle cx="24" cy="27" r="7" fill={LIQ} stroke={LIQ_D} strokeWidth="1.2" />
      {bolt(24, 27, 1.2)}
    </>
  );
}

export function ResIcon({ res, level }: { res: Exclude<ResId, 'parts'>; level: number }) {
  return (
    <svg className="res-svg" viewBox="0 0 48 48" aria-hidden="true">
      {res === 'coins' && <Coins level={level} />}
      {res === 'gems' && <Gems level={level} />}
      {res === 'elixir' && <Elixir level={level} />}
    </svg>
  );
}

/** Детали: силуэт инструмента 1-го уровня проявляется по мере сборки + кольцо прогресса из 4 частей. */
export function PartsIcon({ chain, level }: { chain: ChainId; level: number }) {
  const icon = CHAINS[chain].generators[0].icon;
  const arcs = Array.from({ length: RES_MAX_LEVEL }, (_, i) => {
    const a0 = (i / 4) * 2 * Math.PI - Math.PI / 2 + 0.12;
    const a1 = ((i + 1) / 4) * 2 * Math.PI - Math.PI / 2 - 0.12;
    const r = 21;
    const p = (a: number) => `${24 + r * Math.cos(a)} ${24 + r * Math.sin(a)}`;
    return <path key={i} d={`M${p(a0)} A${r} ${r} 0 0 1 ${p(a1)}`} stroke={i < level ? '#f2b134' : '#d8c3a8'} strokeWidth="4" fill="none" strokeLinecap="round" />;
  });
  return (
    <span className="parts-icon" style={{ ['--done' as string]: level / RES_MAX_LEVEL }}>
      <span className="parts-tool">{icon}</span>
      <svg viewBox="0 0 48 48" aria-hidden="true">{arcs}</svg>
      <span className="parts-badge">🔩</span>
    </span>
  );
}
