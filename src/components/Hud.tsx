import { CHAINS, CHEST_EVERY, CUSTOMERS, ENERGY_MAX, RESOURCES, RES_MAX_LEVEL, genSpawn, xpForLevel } from '../game/config';
import { chestProgress, matchOrder, msToNextEnergy, orderCoins, sellValue } from '../game/engine';
import type { GameState, Piece } from '../game/types';
import { t, tr } from '../i18n';
import { Icon, RichText } from '../icons/Icon';
import { PieceIcon, defOf } from './Board';
import { Coin } from './Coin';

const mmss = (ms: number) => {
  const s = Math.ceil(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

/** Верхняя панель: уровень с кольцом опыта и счётчики-«капсулы». У каждого счётчика data-fx — туда летят награды. */
export function TopBar({ s, now, onShop }: { s: GameState; now: number; onShop: () => void }) {
  const left = msToNextEnergy(s, now);
  const xp = Math.min(1, s.xp / xpForLevel(s.level));
  const R = 17, C = 2 * Math.PI * R;
  return (
    <header className="topbar">
      <div className="lvl-badge" data-fx="xp" title="XP">
        <svg viewBox="0 0 40 40">
          <circle cx="20" cy="20" r={R} className="lvl-track" />
          <circle cx="20" cy="20" r={R} className="lvl-fill" strokeDasharray={C} strokeDashoffset={C * (1 - xp)} />
        </svg>
        <b>{s.level}</b>
      </div>
      <button className="pill" data-fx="energy" onClick={onShop}>
        <Icon e="⚡" className="pill-ico" />
        <span className="pill-val"><b>{s.energy}</b><small>{left === null ? `/${ENERGY_MAX}` : mmss(left)}</small></span>
        <i className="pill-plus">+</i>
      </button>
      <div className="pill" data-fx="coins">
        <Icon e="🪙" className="pill-ico" />
        <span className="pill-val"><b>{s.coins}</b></span>
      </div>
      <button className="pill" data-fx="gems" onClick={onShop}>
        <Icon e="💎" className="pill-ico" />
        <span className="pill-val"><b>{s.gems}</b></span>
        <i className="pill-plus">+</i>
      </button>
      <div className="pill" data-fx="stars">
        <Icon e="⭐" className="pill-ico" />
        <span className="pill-val"><b>{s.stars}</b></span>
      </div>
    </header>
  );
}

export function ChestBar({ s }: { s: GameState }) {
  const n = chestProgress(s);
  return (
    <div className="chestbar" title={t('chestHint')}>
      <Icon e="🎁" className="chest-ico" />
      <div className="track"><div className="fill" style={{ width: `${(n / CHEST_EVERY) * 100}%` }} /></div>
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
          <div key={o.id} className={`order ${ready ? 'ready' : ''}`} data-order={o.id}>
            <div className="who">
              <span className="avatar"><Icon e={c.icon} /></span>
              <small>{tr(c.name)}</small>
            </div>
            <div className="needs">
              {o.needs.map((n, i) => {
                const it = CHAINS[n.chain].items[n.level - 1];
                return (
                  <span key={i} className="need" title={tr(it.name)} style={{ ['--tint' as string]: CHAINS[n.chain].color }}>
                    <Icon e={it.icon} />
                    <i>{n.level}</i>
                  </span>
                );
              })}
            </div>
            {ready ? (
              <button className="serve" onClick={() => onServe(o.id)}>{t('give')}</button>
            ) : (
              <div className="reward">
                <span><Coin />{orderCoins(s, o)}</span>
                <span><Icon e="⭐" className="inline" />{o.stars}</span>
              </div>
            )}
          </div>
        );
      })}
    </section>
  );
}

function InfoShell({ piece, title, lines, children, onInfo }: { piece: Piece; title: React.ReactNode; lines: React.ReactNode[]; children?: React.ReactNode; onInfo: () => void }) {
  return (
    <div className="infobar">
      <span className={`info-icon piece ${piece.kind}`} style={{ ['--tint' as string]: piece.kind === 'item' || piece.kind === 'gen' ? CHAINS[piece.chain].color : undefined }}>
        <PieceIcon p={piece} />
      </span>
      <div className="info-text">
        <b>{title}</b>
        {lines.map((l, i) => <small key={i}>{l}</small>)}
      </div>
      {children}
      <button className="info-btn" onClick={onInfo} aria-label={t('more')}>
        <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="none" stroke="currentColor" strokeWidth="2" /><path d="M12 11v6M12 7.5v.01" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" /></svg>
      </button>
    </div>
  );
}

export function InfoBar({ piece, onSell, onCollect, onInfo }: { piece: Piece | null; onSell: () => void; onCollect: () => void; onInfo: () => void }) {
  if (!piece) return <div className="infobar empty">{t('mergeHint')}</div>;
  if (piece.kind === 'chest') {
    return <InfoShell piece={piece} onInfo={onInfo} title={`${tr(defOf(piece).name)} · ${piece.items.length} ${t('pcs')}`} lines={[t('chestTap')]} />;
  }
  if (piece.kind === 'res') {
    const r = RESOURCES[piece.res];
    if (piece.res === 'parts') {
      const tool = CHAINS[piece.chain ?? 'wood'].generators[0];
      return (
        <InfoShell piece={piece} onInfo={onInfo}
          title={<>{tr(r.name[piece.level - 1])}: <Icon e={tool.icon} className="inline" /> {tr(tool.name)} · {piece.level}/{RES_MAX_LEVEL}</>}
          lines={[piece.level < RES_MAX_LEVEL ? t('partsHint') : t('partsReady')]} />
      );
    }
    const now = r.rewards[piece.level - 1];
    const unit = piece.res === 'coins' ? <Coin /> : piece.res === 'gems' ? <Icon e="💎" className="inline" /> : <Icon e="⚡" className="inline" />;
    return (
      <InfoShell piece={piece} onInfo={onInfo} title={`${tr(r.name[piece.level - 1])} · ${piece.level}/${RES_MAX_LEVEL}`}
        lines={[r.rewards.map((v, i) => (i === piece.level - 1 ? `[${v}]` : v)).join(' → ') + ` ${tr(r.unit)}`]}>
        <button className="btn-primary small" onClick={onCollect}>{t('take')} +{now} {unit}</button>
      </InfoShell>
    );
  }
  const chain = CHAINS[piece.chain];
  const list = piece.kind === 'gen' ? chain.generators : chain.items;
  const nextDef = list[piece.level];
  const nextLine = nextDef ? <>2× → <Icon e={nextDef.icon} className="inline" /> {tr(nextDef.name)}</> : t('maxLevel');
  if (piece.kind === 'gen') {
    const { base, bonusChance } = genSpawn(piece.level);
    const item = chain.items[base - 1];
    return (
      <InfoShell piece={piece} onInfo={onInfo} title={`${tr(defOf(piece).name)} · ${t('level')} ${piece.level}`}
        lines={[<>{t('produces')} <Icon e={item.icon} className="inline" /> {t('level')} {base} · {Math.round(bonusChance * 100)}% {t('levelUpChance')}</>, nextLine]} />
    );
  }
  return (
    <InfoShell piece={piece} onInfo={onInfo} title={`${tr(defOf(piece).name)} · ${t('level')} ${piece.level}`} lines={[nextLine]}>
      <button className="btn-ghost small" onClick={onSell}>{t('sell')} +{sellValue(piece)} <Coin /></button>
    </InfoShell>
  );
}

export function Toast({ text }: { text: string | null }) {
  return <div className={`toast ${text ? 'show' : ''}`}>{text && <RichText text={text} />}</div>;
}
