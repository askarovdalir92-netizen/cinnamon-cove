import { CHAINS, CHEST_EVERY, CUSTOMERS, ENERGY_MAX, RESOURCES, RES_MAX_LEVEL, genSpawn } from '../game/config';
import { chestProgress, matchOrder, msToNextEnergy, orderCoins, sellValue } from '../game/engine';
import type { GameState, Piece } from '../game/types';
import { t, tr } from '../i18n';
import { PieceIcon, defOf, iconOf } from './Board';
import { Coin } from './Coin';

const mmss = (ms: number) => {
  const s = Math.ceil(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

export function TopBar({ s, now, onShop }: { s: GameState; now: number; onShop: () => void }) {
  const left = msToNextEnergy(s, now);
  return (
    <header className="topbar">
      <div className="lvl-badge" title="XP">
        <b>{s.level}</b>
      </div>
      <button className="pill energy" onClick={onShop}>
        ⚡ <b>{s.energy}</b>
        <small>{left === null ? `/${ENERGY_MAX}` : mmss(left)}</small>
        <i>+</i>
      </button>
      <div className="pill"><Coin /> <b>{s.coins}</b></div>
      <button className="pill" onClick={onShop}>
        💎 <b>{s.gems}</b>
        <i>+</i>
      </button>
      <div className="pill">⭐ <b>{s.stars}</b></div>
    </header>
  );
}

export function ChestBar({ s }: { s: GameState }) {
  const n = chestProgress(s);
  return (
    <div className="chestbar" title={t('chestHint')}>
      <span>🎁</span>
      <div className="track">
        {Array.from({ length: CHEST_EVERY }, (_, i) => (
          <i key={i} className={i < n ? 'on' : ''} />
        ))}
      </div>
      <small>
        {n}/{CHEST_EVERY}
        {s.pendingChests > 0 ? ` · +${s.pendingChests}` : ''}
      </small>
    </div>
  );
}

export function Orders({ s, onServe }: { s: GameState; onServe: (id: number) => void }) {
  return (
    <section className="orders">
      {s.orders.map((o) => {
        const ready = !!matchOrder(s.board, o);
        const c = CUSTOMERS[o.customer];
        return (
          <div key={o.id} className={`order ${ready ? 'ready' : ''}`}>
            <div className="who">
              <span className="avatar">{c.icon}</span>
              <small>{tr(c.name)}</small>
            </div>
            <div className="needs">
              {o.needs.map((n, i) => (
                <span key={i} className="need" title={tr(CHAINS[n.chain].items[n.level - 1].name)}>
                  {CHAINS[n.chain].items[n.level - 1].icon}
                </span>
              ))}
            </div>
            {ready ? (
              <button className="serve" onClick={() => onServe(o.id)}>
                {t('give')}
              </button>
            ) : (
              <div className="reward">
                <Coin />{orderCoins(s, o)} ⭐{o.stars}
              </div>
            )}
          </div>
        );
      })}
    </section>
  );
}

export function InfoBar({ piece, onSell, onCollect, onInfo }: { piece: Piece | null; onSell: () => void; onCollect: () => void; onInfo: () => void }) {
  if (!piece) return <div className="infobar muted">{t('mergeHint')}</div>;
  if (piece.kind === 'chest') {
    return (
      <div className="infobar">
        <span className="emoji">{iconOf(piece)}</span>
        <div>
          <b>{tr(defOf(piece).name)} · {piece.items.length} {t('pcs')}</b>
          <small>{t('chestTap')}</small>
        </div>
        <button className="info-btn" onClick={onInfo} aria-label={t('more')}>ⓘ</button>
      </div>
    );
  }
  if (piece.kind === 'res') {
    const r = RESOURCES[piece.res];
    const icon = <span className="info-icon"><PieceIcon p={piece} /></span>;
    if (piece.res === 'parts') {
      const tool = CHAINS[piece.chain ?? 'wood'].generators[0];
      return (
        <div className="infobar">
          {icon}
          <div>
            <b>{tr(r.name[piece.level - 1])}: {tool.icon} {tr(tool.name)} · {piece.level}/{RES_MAX_LEVEL}</b>
            <small>{piece.level < RES_MAX_LEVEL ? t('partsHint') : t('partsReady')}</small>
          </div>
          <button className="info-btn" onClick={onInfo} aria-label={t('more')}>ⓘ</button>
        </div>
      );
    }
    const now = r.rewards[piece.level - 1];
    const ladder = r.rewards.map((v, i) => (i === piece.level - 1 ? `[${v}]` : v)).join(' → ');
    const unit = piece.res === 'coins' ? <Coin /> : piece.res === 'gems' ? '💎' : '⚡';
    return (
      <div className="infobar">
        {icon}
        <div>
          <b>{tr(r.name[piece.level - 1])} · {piece.level}/{RES_MAX_LEVEL}</b>
          <small>{ladder} {tr(r.unit)}</small>
        </div>
        <button className="collect-btn" onClick={onCollect}>
          {t('take')} +{now} {unit}
        </button>
        <button className="info-btn" onClick={onInfo} aria-label={t('more')}>ⓘ</button>
      </div>
    );
  }
  const chain = CHAINS[piece.chain];
  const list = piece.kind === 'gen' ? chain.generators : chain.items;
  const nextDef = list[piece.level];
  const nextLine = nextDef ? `2× → ${nextDef.icon} ${tr(nextDef.name)}` : t('maxLevel');
  if (piece.kind === 'gen') {
    const { base, bonusChance } = genSpawn(piece.level);
    const item = chain.items[base - 1];
    return (
      <div className="infobar">
        <span className="info-icon piece-like"><PieceIcon p={piece} /></span>
        <div>
          <b>
            {tr(defOf(piece).name)} · {t('level')} {piece.level}
          </b>
          <small>
            {t('produces')} {item.icon} {t('level')} {base}, {Math.round(bonusChance * 100)}% {t('levelUpChance')} · −1 ⚡
          </small>
          <small>{nextLine}</small>
        </div>
        <button className="info-btn" onClick={onInfo} aria-label={t('more')}>ⓘ</button>
      </div>
    );
  }
  return (
    <div className="infobar">
      <span className="emoji">{iconOf(piece)}</span>
      <div>
        <b>
          {tr(defOf(piece).name)} · {t('level')} {piece.level}
        </b>
        <small>{nextLine}</small>
      </div>
      <button className="ghost-btn" onClick={onSell}>
        {t('sell')} +{sellValue(piece)} <Coin />
      </button>
      <button className="info-btn" onClick={onInfo} aria-label={t('more')}>ⓘ</button>
    </div>
  );
}

export function Toast({ text }: { text: string | null }) {
  return <div className={`toast ${text ? 'show' : ''}`}>{text}</div>;
}
