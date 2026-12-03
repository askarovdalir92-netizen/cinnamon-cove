import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Board } from './components/Board';
import { PieceInfo } from './components/Catalog';
import { City } from './components/City';
import { ChestBar, InfoBar, Orders, Toast, TopBar } from './components/Hud';
import { AdOverlay, Dialogue, ShopPanel } from './components/Panels';
import { AREAS, INTRO, taskCost, type Line } from './content/city';
import { CHAINS } from './game/config';
import { arriveInCell, bump, burst, cellEl, floatText, hudEl, leaveCell, orderEl, pieceEl, pop, shake, shower } from './fx/fx';
import { Icon, iconHTML } from './icons/Icon';
import {
  adsLeft, buyEnergyWithCoins, buyEnergyWithGems, buyGenerator, collectResource, createInitialState, dropPiece,
  doCityTask, fulfillOrder, grantPurchase, markIntroSeen, matchOrder, nextTaskIndex, openChest, orderCoins, rewardAd, sellPiece, setDesign,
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
  const [adPlaying, setAdPlaying] = useState(false);
  const toastTimer = useRef<number>(0);
  // Эффекты, которые нужно запустить, когда новое состояние уже отрисовано (фишка появилась в клетке).
  const fxQueue = useRef<(() => void)[]>([]);
  const afterRender = (fn: () => void) => fxQueue.current.push(fn);
  useLayoutEffect(() => {
    if (!fxQueue.current.length) return;
    const list = fxQueue.current.splice(0);
    requestAnimationFrame(() => list.forEach((fn) => fn()));
  });

  const say = (text: string) => {
    setToast(text);
    clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 2200);
  };

  const handle = (res: { events: GameEvent[]; error?: GameError }) => {
    if (res.error) {
      say(t(ERRORS[res.error]));
      if (res.error === 'no_energy') { shake(hudEl('energy')); setPanel('shop'); }
      if (res.error === 'board_full') shake(document.querySelector('.board'));
      if (res.error === 'not_enough_coins') shake(hudEl('coins'));
      if (res.error === 'not_enough_gems') shake(hudEl('gems'));
      if (res.error === 'not_enough_stars') shake(hudEl('stars'));
      return res;
    }
    for (const e of res.events) {
      if (e.type === 'new_generator' || e.type === 'chest') {
        const idx = e.idx;
        afterRender(() => { pop(pieceEl(idx)); burst(cellEl(idx) ?? document.body, { color: '#b58cff' }); });
      }
      if (e.type === 'merge') {
        const p = e.piece;
        const idx = e.idx;
        afterRender(() => { pop(pieceEl(idx)); burst(cellEl(idx) ?? document.body, { color: p.kind === 'gen' ? '#b58cff' : '#ffd24a', sparks: p.kind === 'gen' ? 14 : 9 }); });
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
      if (e.type === 'level_up') {
        say(t('levelUp')); tick(true);
        afterRender(() => { const el = hudEl('xp'); bump(el); if (el) burst(el, { color: '#5fd3c6', sparks: 14 }); });
      }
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

  if (!s) return <div className="loading"><Icon e="🏗️" size={72} /></div>;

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
    if (cell.kind === 'gen') {
      const r = handle(run((st, n) => tapGenerator(st, idx, n)));
      tick();
      // предмет вылетает из инструмента в свободную клетку, инструмент «пружинит»
      const sp = r.events.find((e) => e.type === 'spawn');
      if (sp && sp.type === 'spawn') afterRender(() => { pop(pieceEl(idx)); arriveInCell(idx, sp.idx); });
    }
    if (cell.kind === 'chest') {
      const before = s.board;
      const r = handle(run((st) => openChest(st, idx)));
      tick(true);
      if (!r.error) {
        // всё, что появилось на поле, вылетает из сундука веером
        afterRender(() => {
          burst(cellEl(idx) ?? document.body, { color: '#ffd24a', sparks: 16 });
          const now = document.querySelectorAll<HTMLElement>('[data-idx]');
          let k = 0;
          now.forEach((el) => {
            const i = Number(el.dataset.idx);
            const appeared = el.querySelector('.piece') && (!before[i] || (i === idx && before[i]?.kind === 'chest'));
            if (appeared && !(i === idx && el.querySelector('.piece.chest'))) arriveInCell(idx, i, k++ * 70);
          });
        });
      }
    }
    // Собранные детали (4/4) превращаются в инструмент по тапу.
    if (cell.kind === 'res' && cell.res === 'parts' && cell.level >= 4) handle(run((st, n) => collectResource(st, idx, n)));
  };

  const onCollect = () => {
    if (selected === null) return;
    const cell = s.board[selected];
    if (!cell || cell.kind !== 'res') return;
    const target = cell.res === 'coins' ? hudEl('coins') : cell.res === 'gems' ? hudEl('gems') : hudEl('energy');
    const icon = cell.res === 'coins' ? '🪙' : cell.res === 'gems' ? '💎' : '⚡';
    const from = cellEl(selected)?.getBoundingClientRect();
    leaveCell(selected, target);
    if (from && cell.res !== 'parts') shower(from, target, iconHTML(icon), Math.min(6, cell.level + 2));
    const r = handle(run((st, n) => collectResource(st, selected, n)));
    if (!r.error) {
      setSelected(null);
      tick(true);
      const ev = r.events.find((e) => e.type === 'collect');
      if (ev && ev.type === 'collect' && target) window.setTimeout(() => floatText(target, `+${ev.amount}`, '#1f8a4c'), 550);
    }
  };

  const onServe = (id: number) => {
    const order = s.orders.find((o) => o.id === id);
    const card = orderEl(id);
    const cells = order ? matchOrder(s.board, order) : null;
    if (!order || !card || !cells) return handle(run((st, n) => fulfillOrder(st, id, n)));
    // изделия улетают к заказчику, оттуда — монеты и звёзды в счётчики
    cells.forEach((i, k) => leaveCell(i, card, k * 90));
    const rect = card.getBoundingClientRect();
    const coins = orderCoins(s, order);
    const r = handle(run((st, n) => fulfillOrder(st, id, n)));
    if (r.error) return;
    tick(true);
    window.setTimeout(() => {
      burst(rect, { color: '#3ccf6e', sparks: 12 });
      shower(rect, hudEl('coins'), iconHTML('🪙'), 5);
      shower(rect, hudEl('stars'), iconHTML('⭐'), Math.min(3, order.stars + 1));
      const c = hudEl('coins');
      if (c) window.setTimeout(() => floatText(c, `+${coins}`, '#1f8a4c'), 650);
    }, 420);
  };

  const onSell = () => {
    if (selected === null) return;
    leaveCell(selected, hudEl('coins'));
    handle(run((st) => sellPiece(st, selected)));
    setSelected(null);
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
    if (earned) {
      handle(run((st, n) => rewardAd(st, n)));
      say(`+25 ⚡`);
      afterRender(() => { const el = hudEl('energy'); bump(el); if (el) { burst(el, { color: '#ffd24a' }); floatText(el, '+25', '#b07a00'); } });
    }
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
        <div className="view view-board" key="board">
          <ChestBar s={s} />
          <Orders s={s} onServe={onServe} />
          <div className="board-wrap">
            <Board board={s.board} selected={selected} wanted={wanted} onTap={onTap} onDrop={onDrop} />
          </div>
          <InfoBar
            piece={selected !== null ? s.board[selected] : null}
            onSell={onSell}
            onCollect={onCollect}
            onInfo={() => setPanel('info')}
          />
        </div>
      ) : (
        <div className="view view-city" key="city">
        <City
          s={s}
          area={area}
          setArea={setArea}
          onTask={onCityTask}
          onDesign={(id, v) => { replace(setDesign(s, id, v)); setBuilt(id); window.setTimeout(() => setBuilt(null), 1400); }}
          built={built}
        />
        </div>
      )}
      <nav className="bottombar three">
        <button className={view === 'board' ? 'on' : ''} onClick={() => setView('board')}><Icon e="🧩" className="nav-ico" /><small>{t('field')}</small></button>
        <button className={view === 'city' ? 'on' : ''} onClick={() => setView('city')}>
          <Icon e="🏙️" className="nav-ico" /><small>{t('city')}</small>
          {cityReady && <span className="dot" />}
        </button>
        <button onClick={() => setPanel('shop')}><Icon e="🛒" className="nav-ico" /><small>{t('shop')}</small></button>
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
