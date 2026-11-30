import { useState } from 'react';
import {
  AD_REWARD_ENERGY, CHAINS, COIN_ENERGY_AMOUNT, NEW_GEN_GEM_COST, COIN_ENERGY_COST, GEM_REFILL_COST, GEM_REFILL_ENERGY, SHOP_PRODUCTS,
} from '../game/config';
import { adsLeft, coinBuysLeft, unlockedChains } from '../game/engine';
import type { ChainId, GameState } from '../game/types';
import { SPEAKERS, type Line } from '../content/city';
import { t, tr } from '../i18n';
import { priceOf } from '../services/iap';
import { isNative } from '../services/platform';
import { Coin } from './Coin';

export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <div className="backdrop" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-head">
          <h2>{title}</h2>
          <button className="x" onClick={onClose} aria-label={t('close')}>
            ✕
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

/** Сброс в два нажатия: системный confirm() недоступен в некоторых WebView и iframe. */
export function ResetButton({ onReset }: { onReset: () => void }) {
  const [armed, setArmed] = useState(false);
  return (
    <button className="link" onClick={() => (armed ? onReset() : setArmed(true))}>
      {armed ? t('resetConfirm') : t('reset')}
    </button>
  );
}

export function ShopPanel({
  s, now, onClose, onAd, onGemRefill, onCoinRefill, onBuyTool, onBuy, onRestore, onReset,
}: {
  s: GameState; now: number; onClose: () => void; onAd: () => void; onGemRefill: () => void; onCoinRefill: () => void;
  onBuyTool: (chain: ChainId) => void;
  onReset: () => void;
  onBuy: (id: string) => void; onRestore: () => void;
}) {
  const ads = adsLeft(s, now);
  const coinBuys = coinBuysLeft(s, now);
  return (
    <Sheet title={t('shop')} onClose={onClose}>
      <h3>{t('energyShop')}</h3>
      <div className="shop-grid">
        <button className={`card ${ads > 0 ? '' : 'off'}`} onClick={onAd}>
          <span className="emoji">📺</span>
          <b>+{AD_REWARD_ENERGY} ⚡</b>
          <small>{t('watchAd')} · {ads} {t('left')}</small>
        </button>
        <button className="card" onClick={onGemRefill}>
          <span className="emoji">🔋</span>
          <b>+{GEM_REFILL_ENERGY} ⚡</b>
          <small>💎 {GEM_REFILL_COST}</small>
        </button>
        <button className={`card ${coinBuys > 0 ? '' : 'off'}`} onClick={onCoinRefill}>
          <span className="emoji">🥫</span>
          <b>+{COIN_ENERGY_AMOUNT} ⚡</b>
          <small><Coin /> {COIN_ENERGY_COST} · {coinBuys} {t('left')}</small>
        </button>
      </div>
      <h3>{t('toolsShop')}</h3>
      <div className="shop-grid">
        {unlockedChains(s).map((c) => (
          <button key={c} className={`card ${s.gems >= NEW_GEN_GEM_COST ? '' : 'off'}`} onClick={() => onBuyTool(c)}>
            <span className="emoji">{CHAINS[c].generators[0].icon}</span>
            <b>{tr(CHAINS[c].generators[0].name)}</b>
            <small>💎 {NEW_GEN_GEM_COST}</small>
          </button>
        ))}
      </div>
      <h3>{t('gemsShop')}</h3>
      <div className="shop-list">
        {SHOP_PRODUCTS.map((p) => {
          const owned = p.oneTime && s.purchases.includes(p.id);
          return (
            <button key={p.id} className={`row ${p.oneTime ? 'hot' : ''} ${owned ? 'off' : ''}`} onClick={() => !owned && onBuy(p.id)}>
              <span className="emoji">{p.icon}</span>
              <span className="grow">
                <b>{tr(p.title)}</b>
                <small>
                  💎 {p.gems}
                  {p.energy ? ` · ⚡ ${p.energy}` : ''}
                  {p.coins ? <> · <Coin /> {p.coins}</> : ''}
                </small>
              </span>
              {p.badge && !owned && <span className="badge">{tr(p.badge)}</span>}
              <span className="price">{owned ? t('owned') : priceOf(p.id)}</span>
            </button>
          );
        })}
      </div>
      <button className="link" onClick={onRestore}>{t('restore')}</button>
      <ResetButton onReset={onReset} />
      {!isNative() && <p className="muted small center">{t('demoNote')}</p>}
    </Sheet>
  );
}

export function Dialogue({ lines, onDone }: { lines: Line[]; onDone: () => void }) {
  const [i, setI] = useState(0);
  const line = lines[i];
  if (!line) return null;
  const sp = SPEAKERS[line.who];
  const advance = () => (i + 1 < lines.length ? setI(i + 1) : onDone());
  return (
    <div className="dialogue-backdrop" onClick={advance}>
      <div className={`dialogue ${line.who === 'mira' ? 'right' : ''}`}>
        <div className="speaker">
          <span className="portrait">{sp.icon}</span>
          <b>{tr(sp.name)}</b>
        </div>
        <p key={i} className="typed">{tr(line.text)}</p>
        <small className="muted">
          {t('next')} ▸ {i + 1}/{lines.length}
        </small>
      </div>
    </div>
  );
}

export function AdOverlay() {
  return (
    <div className="backdrop">
      <div className="ad-mock">
        <span className="emoji big">📺</span>
        <p>{t('adPlaying')}</p>
        <div className="progress"><div className="fill-anim" /></div>
      </div>
    </div>
  );
}
