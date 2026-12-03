import { useEffect, useState } from 'react';
import {
  AD_REWARD_ENERGY, CHAINS, COIN_ENERGY_AMOUNT, NEW_GEN_GEM_COST, COIN_ENERGY_COST, GEM_REFILL_COST, GEM_REFILL_ENERGY, SHOP_PRODUCTS,
} from '../game/config';
import { adsLeft, coinBuysLeft, unlockedChains } from '../game/engine';
import type { ChainId, GameState } from '../game/types';
import { SPEAKERS, type Line } from '../content/city';
import { t, tr } from '../i18n';
import { Icon } from '../icons/Icon';
import { priceOf } from '../services/iap';
import { isNative } from '../services/platform';
import { Coin } from './Coin';

const EXIT_MS = 230;

/** Закрытие с анимацией: сначала проигрываем выход, потом убираем компонент. */
export function useClosable(onClose: () => void) {
  const [closing, setClosing] = useState(false);
  const close = () => {
    if (closing) return;
    setClosing(true);
    window.setTimeout(onClose, EXIT_MS);
  };
  return [closing, close] as const;
}

export function Sheet({ title, onClose, children }: { title: React.ReactNode; onClose: () => void; children: React.ReactNode }) {
  const [closing, close] = useClosable(onClose);
  return (
    <div className={`backdrop ${closing ? 'closing' : ''}`} onClick={close}>
      <div className="sheet" onClick={(e) => e.stopPropagation()}>
        <div className="grabber" />
        <div className="sheet-head">
          <h2>{title}</h2>
          <button className="x" onClick={close} aria-label={t('close')}>
            <svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" /></svg>
          </button>
        </div>
        <div className="sheet-body">{children}</div>
      </div>
    </div>
  );
}

/** Сброс в два нажатия: системный confirm() недоступен в некоторых WebView и iframe. */
export function ResetButton({ onReset }: { onReset: () => void }) {
  const [armed, setArmed] = useState(false);
  return (
    <button className={`link ${armed ? 'danger' : ''}`} onClick={() => (armed ? onReset() : setArmed(true))}>
      {armed ? t('resetConfirm') : t('reset')}
    </button>
  );
}

export function ShopPanel({
  s, now, onClose, onAd, onGemRefill, onCoinRefill, onBuyTool, onBuy, onRestore, onReset,
}: {
  s: GameState; now: number; onClose: () => void; onAd: () => void; onGemRefill: () => void; onCoinRefill: () => void;
  onBuyTool: (chain: ChainId) => void; onReset: () => void; onBuy: (id: string) => void; onRestore: () => void;
}) {
  const ads = adsLeft(s, now);
  const coinBuys = coinBuysLeft(s, now);
  return (
    <Sheet title={t('shop')} onClose={onClose}>
      <h3>{t('energyShop')}</h3>
      <div className="shop-grid">
        <button className={`card ${ads > 0 ? '' : 'off'}`} onClick={onAd}>
          <span className="card-ico"><Icon e="📺" /></span>
          <b>+{AD_REWARD_ENERGY} <Icon e="⚡" className="inline" /></b>
          <small>{t('watchAd')} · {ads} {t('left')}</small>
        </button>
        <button className="card" onClick={onGemRefill}>
          <span className="card-ico"><Icon e="🔋" /></span>
          <b>+{GEM_REFILL_ENERGY} <Icon e="⚡" className="inline" /></b>
          <small><Icon e="💎" className="inline" /> {GEM_REFILL_COST}</small>
        </button>
        <button className={`card ${coinBuys > 0 ? '' : 'off'}`} onClick={onCoinRefill}>
          <span className="card-ico"><Icon e="🥫" /></span>
          <b>+{COIN_ENERGY_AMOUNT} <Icon e="⚡" className="inline" /></b>
          <small><Coin /> {COIN_ENERGY_COST} · {coinBuys} {t('left')}</small>
        </button>
      </div>
      <h3>{t('toolsShop')}</h3>
      <div className="shop-grid">
        {unlockedChains(s).map((c) => (
          <button key={c} className={`card ${s.gems >= NEW_GEN_GEM_COST ? '' : 'off'}`} onClick={() => onBuyTool(c)} style={{ ['--tint' as string]: CHAINS[c].color }}>
            <span className="card-ico tinted"><Icon e={CHAINS[c].generators[0].icon} /></span>
            <b className="clip">{tr(CHAINS[c].generators[0].name)}</b>
            <small><Icon e="💎" className="inline" /> {NEW_GEN_GEM_COST}</small>
          </button>
        ))}
      </div>
      <h3>{t('gemsShop')}</h3>
      <div className="shop-list">
        {SHOP_PRODUCTS.map((p) => {
          const owned = p.oneTime && s.purchases.includes(p.id);
          return (
            <button key={p.id} className={`row ${p.oneTime ? 'hot' : ''} ${owned ? 'off' : ''}`} onClick={() => !owned && onBuy(p.id)}>
              <span className="row-ico"><Icon e={p.icon} /></span>
              <span className="grow">
                <b>{tr(p.title)}</b>
                <small>
                  <Icon e="💎" className="inline" /> {p.gems}
                  {p.energy ? <> · <Icon e="⚡" className="inline" /> {p.energy}</> : null}
                  {p.coins ? <> · <Coin /> {p.coins}</> : null}
                </small>
              </span>
              {p.badge && !owned && <span className="badge">{tr(p.badge)}</span>}
              <span className="price">{owned ? t('owned') : priceOf(p.id)}</span>
            </button>
          );
        })}
      </div>
      <div className="sheet-foot">
        <button className="link" onClick={onRestore}>{t('restore')}</button>
        <ResetButton onReset={onReset} />
      </div>
      {!isNative() && <p className="muted small center">{t('demoNote')}</p>}
    </Sheet>
  );
}

/** Диалог: текст печатается, тап — допечатать или дальше. Выход — с анимацией. */
export function Dialogue({ lines, onDone }: { lines: Line[]; onDone: () => void }) {
  const [i, setI] = useState(0);
  const [shown, setShown] = useState(0);
  const [closing, close] = useClosable(onDone);
  const line = lines[i];
  const full = line ? tr(line.text) : '';
  useEffect(() => {
    setShown(0);
    const id = window.setInterval(() => setShown((n) => (n >= full.length ? (window.clearInterval(id), n) : n + 2)), 18);
    return () => window.clearInterval(id);
  }, [i, full]);
  if (!line) return null;
  const sp = SPEAKERS[line.who];
  const advance = () => {
    if (shown < full.length) return setShown(full.length);
    if (i + 1 < lines.length) setI(i + 1);
    else close();
  };
  return (
    <div className={`dialogue-backdrop ${closing ? 'closing' : ''}`} onClick={advance}>
      <div className={`dialogue ${line.who === 'mira' ? 'right' : ''}`} key={i}>
        <div className="speaker">
          <span className="portrait"><Icon e={sp.icon} /></span>
          <b>{tr(sp.name)}</b>
        </div>
        <p>{full.slice(0, shown)}<span className="caret" /></p>
        <div className="dlg-foot">
          <span className="dots">{lines.map((_, k) => <i key={k} className={k <= i ? 'on' : ''} />)}</span>
          <small>{t('next')} ›</small>
        </div>
      </div>
    </div>
  );
}

export function AdOverlay() {
  return (
    <div className="backdrop center-modal">
      <div className="ad-mock">
        <Icon e="📺" size={64} />
        <p>{t('adPlaying')}</p>
        <div className="progress"><div className="fill-anim" /></div>
      </div>
    </div>
  );
}
