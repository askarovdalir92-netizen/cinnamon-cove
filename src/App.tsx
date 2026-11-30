import { useEffect, useMemo, useRef, useState } from 'react';
import { Board } from './components/Board';
import { PieceInfo } from './components/Catalog';
import { City } from './components/City';
import { ChestBar, InfoBar, Orders, Toast, TopBar } from './components/Hud';
import { AdOverlay, Dialogue, ShopPanel } from './components/Panels';
import { AREAS, INTRO, taskCost, type Line } from './content/city';
import { CHAINS } from './game/config';
import {
  adsLeft, buyEnergyWithCoins, buyEnergyWithGems, buyGenerator, collectResource, createInitialState, dropPiece,
  doCityTask, fulfillOrder, grantPurchase, markIntroSeen, nextTaskIndex, openChest, rewardAd, sellPiece, setDesign,
  tapGenerator, areaUnlocked,
} from './game/engine';
import type { GameError, GameEvent } from './game/types';
import { useGame } from './game/useGame';
import { t, tr } from './i18n';
import { showRewarded } from './services/ads';
import { track } from './services/analytics';
import { tick } from './services/haptics';
import { purchase, restorePurchases } from './services/iap';
import { clearSave } from './services/storage';

const ERRORS: Record<GameError, Parameters<typeof t>[0]> = {
  no_energy: 'noEnergy',
  board_full: 'boardFull',
  not_enough_stars: 'notEnoughStars',
  not_enough_gems: 'notEnoughGems',
  not_enough_coins: 'notEnoughCoins',
  not_max_level: 'notMax',
  daily_limit: 'dailyLimit',
  cannot_fulfill: 'cannotFulfill',
  already_owned: 'alreadyOwned',
  locked: 'locked',
};

type View = 'board' | 'city';
type Panel = 'shop' | 'info' | null;

export default function App() {
  const { state: s, now, run, replace } = useGame();
  const [view, setView] = useState<View>('board');
  const [area, setArea] = useState<number | null>(null);
  const [built, setBuilt] = useState<string | null>(null);
  const [selected, setSelected] = useState<number | null>(null);
  const [panel, setPanel] = useState<Panel>(null);
  const [dialogue, setDialogue] = useState<Line[] | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [pulse, setPulse] = useState<{ idx: number; key: number } | null>(null);
  const [adPlaying, setAdPlaying] = useState(false);
  const toastTimer = useRef<number>(0);

  const say = (text: string) => {
    setToast(text);
    clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 2200);
  };

  const handle = (res: { events: GameEvent[]; error?: GameError }) => {
    if (res.error) {
      say(t(ERRORS[res.error]));
      if (res.error === 'no_energy') setPanel('shop');
      return res;
    }
    for (const e of res.events) {
      if (e.type === 'spawn' || e.type === 'merge' || e.type === 'new_generator' || e.type === 'chest' || e.type === 'chest_open') {
        setPulse({ idx: e.idx, key: Date.now() });
      }
      if (e.type === 'merge') {
        const p = e.piece;
        tick(p.kind !== 'item' || p.level >= 4);
        if (p.kind === 'gen') {
          const g = CHAINS[p.chain].generators[p.level - 1];
          say(`${t('toolUpgraded')}: ${g.icon} ${tr(g.name)}`);
          track('tool_upgrade', { chain: p.chain, level: p.level });
        }
      }
      if (e.type === 'chest') { say(t('chestNew')); tick(true); track('chest_earned'); }
      if (e.type === 'collect' && e.res !== 'parts') {
        const unit = e.res === 'coins' ? '' : e.res === 'gems' ? ' 💎' : ' ⚡';
        say(`${t('collected')}: +${e.amount}${unit}`);
        track('resource_collect', { res: e.res, amount: e.amount });
      }
      if (e.type === 'chain_unlocked') {
        const c = CHAINS[e.chain];
        say(`${t('chainUnlocked')}: ${c.generators[0].icon} ${tr(c.title)}`);
      }
      if (e.type === 'new_generator' && !res.events.some((x) => x.type === 'level_up' || x.type === 'chain_unlocked')) {
        say(`${t('newTool')}: ${CHAINS[e.chain].generators[0].icon}`);
      }
      if (e.type === 'level_up') { say(t('levelUp')); tick(true); }
      if (e.type === 'task_done') {
        const task = AREAS[e.area].tasks[e.task];
        track('city_task', { area: AREAS[e.area].id, task: task.id });
        tick(true);
        say(e.areaDone ? `${t('areaDone')} +${e.gems} 💎` : `✔ ${tr(task.title)}`);
      }
      if (e.type === 'order_done') track('order_complete', { coins: e.coins });
    }
    return res;
  };

  // Вступление показываем один раз.
  useEffect(() => {
    if (!s || dialogue) return;
    if (!s.seenIntro.includes(0)) {
      setDialogue(INTRO);
      replace(markIntroSeen(s));
    }
  }, [s, dialogue, replace]);

  const wanted = useMemo(() => new Set(s?.orders.flatMap((o) => o.needs.map((n) => `${n.chain}:${n.level}`)) ?? []), [s?.orders]);

  if (!s) return <div className="loading">🏗️</div>;

  // Есть задача в городе, на которую хватает звёзд или монет, — точка на кнопке.
  const cityReady = AREAS.some((_, i) => {
    const ti = nextTaskIndex(s, i);
    if (!areaUnlocked(s, i) || ti < 0) return false;
    const c = taskCost(i, ti);
    return c.currency === 'stars' ? s.stars >= c.amount : s.coins >= c.amount;
  });

  const onTap = (idx: number) => {
    const cell = s.board[idx];
    setSelected(idx);
    if (!cell) return;
    if (cell.kind === 'gen') { handle(run((st, n) => tapGenerator(st, idx, n))); tick(); }
    if (cell.kind === 'chest') { handle(run((st) => openChest(st, idx))); tick(true); }
    // Собранные детали (4/4) превращаются в инструмент по тапу.
    if (cell.kind === 'res' && cell.res === 'parts' && cell.level >= 4) handle(run((st, n) => collectResource(st, idx, n)));
  };

  const onCollect = () => {
    if (selected === null) return;
    const r = handle(run((st, n) => collectResource(st, selected, n)));
    if (!r.error) { setSelected(null); tick(true); }
  };

  const onDrop = (from: number, to: number) => {
    const res = handle(run((st) => dropPiece(st, from, to)));
    if (!res.error) setSelected(to);
  };

  const onCityTask = (area: number, variant: number) => {
    const ti = nextTaskIndex(s, area);
    const task = AREAS[area].tasks[ti];
    const res = handle(run((st, n) => doCityTask(st, area, variant, n)));
    if (res.error || !task) return;
    // анимация стройки, потом — диалог сюжета
    setBuilt(task.id);
    window.setTimeout(() => setBuilt(null), 1400);
    if (task.dialogue) window.setTimeout(() => setDialogue(task.dialogue!), 1100);
  };

  const onAd = async () => {
    if (adsLeft(s, Date.now()) <= 0) return say(t('dailyLimit'));
    const earned = await showRewarded(() => setAdPlaying(true));
    setAdPlaying(false);
    if (earned) { handle(run((st, n) => rewardAd(st, n))); say(`+25 ⚡`); }
    else say(t('adFail'));
  };

  const onBuy = async (id: string) => {
    const outcome = await purchase(id);
    if (outcome === 'success') { handle(run((st, n) => grantPurchase(st, id, n))); say(t('purchased')); }
    else if (outcome === 'error') say(t('purchaseError'));
  };

  const onRestore = async () => {
    const ids = await restorePurchases();
    ids.forEach((id) => run((st, n) => grantPurchase(st, id, n)));
    say(t('purchased'));
  };

  const onReset = async () => {
    await clearSave();
    replace(createInitialState(Date.now()));
    setPanel(null);
    setSelected(null);
    setView('board');
  };

  return (
    <div className="app">
      <TopBar s={s} now={now} onShop={() => setPanel('shop')} />
      {view === 'board' ? (
        <>
          <ChestBar s={s} />
          <Orders s={s} onServe={(id) => handle(run((st, n) => fulfillOrder(st, id, n)))} />
          <div className="board-wrap">
            <Board board={s.board} selected={selected} wanted={wanted} pulse={pulse} onTap={onTap} onDrop={onDrop} />
          </div>
          <InfoBar
            piece={selected !== null ? s.board[selected] : null}
            onSell={() => selected !== null && (handle(run((st) => sellPiece(st, selected))), setSelected(null))}
            onCollect={onCollect}
            onInfo={() => setPanel('info')}
          />
        </>
      ) : (
        <City
          s={s}
          area={area}
          setArea={setArea}
          onTask={onCityTask}
          onDesign={(id, v) => { replace(setDesign(s, id, v)); setBuilt(id); window.setTimeout(() => setBuilt(null), 1400); }}
          built={built}
        />
      )}
      <nav className="bottombar three">
        <button className={view === 'board' ? 'on' : ''} onClick={() => setView('board')}>🧩<small>{t('field')}</small></button>
        <button className={view === 'city' ? 'on' : ''} onClick={() => setView('city')}>
          🏙️<small>{t('city')}</small>
          {cityReady && <span className="dot" />}
        </button>
        <button onClick={() => setPanel('shop')}>🛒<small>{t('shop')}</small></button>
      </nav>

      {panel === 'shop' && (
        <ShopPanel
          s={s}
          now={now}
          onClose={() => setPanel(null)}
          onAd={onAd}
          onGemRefill={() => handle(run((st, n) => buyEnergyWithGems(st, n)))}
          onCoinRefill={() => handle(run((st, n) => buyEnergyWithCoins(st, n)))}
          onBuyTool={(chain) => { const r = handle(run((st) => buyGenerator(st, chain))); if (!r.error) setPanel(null); }}
          onBuy={onBuy}
          onRestore={onRestore}
          onReset={onReset}
        />
      )}
      {panel === 'info' && selected !== null && s.board[selected] && (
        <PieceInfo piece={s.board[selected]!} onClose={() => setPanel(null)} />
      )}
      {dialogue && <Dialogue lines={dialogue} onDone={() => setDialogue(null)} />}
      {adPlaying && <AdOverlay />}
      <Toast text={toast} />
    </div>
  );
}
