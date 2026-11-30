// Чистая игровая логика: без React, без DOM, без сети.
// Каждая функция получает состояние и возвращает новое — это легко тестировать и переносить на сервер.

import {
  AD_DAILY_LIMIT, AD_REWARD_ENERGY, BOARD_SIZE, CHAINS, COIN_ENERGY_AMOUNT, COIN_ENERGY_COST, COIN_ENERGY_DAILY,
  COLS, ENERGY_MAX, ENERGY_PER_TAP, ENERGY_REGEN_MS, GEM_REFILL_COST, GEM_REFILL_ENERGY, LEVEL_UP_ENERGY,
  ORDERS_VISIBLE, SHOP_PRODUCTS, CUSTOMERS, GEN_MAX_LEVEL, NEW_GEN_GEM_COST, genSpawn, maxLevel, xpForLevel,
  CHAIN_IDS, CHEST_EVERY, CHEST_MAX_ITEMS, CHEST_MIN_ITEMS, RESOURCES, RES_MAX_LEVEL,
} from './config';
import { AREAS, AREA_DONE_GEMS, UPGRADE_BONUS, taskCost } from '../content/city';
import type { Cell, ChainId, GameEvent, GameState, Need, Order, Piece, ResId, Result } from './types';

export const SAVE_VERSION = 5;

// ─── Детерминированный рандом (mulberry32), seed хранится в сохранении ───

function rand(state: GameState): [number, number] {
  let t = (state.rng + 0x6d2b79f5) | 0;
  const seed = t;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return [((t ^ (t >>> 14)) >>> 0) / 4294967296, seed];
}

function next(s: GameState): number {
  const [r, seed] = rand(s);
  s.rng = seed;
  return r;
}

const clone = (s: GameState): GameState => structuredClone(s);
const ok = (state: GameState, events: GameEvent[] = []): Result => ({ ok: true, state, events });

export const dayKey = (now: number) => new Date(now).toISOString().slice(0, 10);

// ─── Начальное состояние ───

export function createInitialState(now: number, seed = Date.now()): GameState {
  const board: Cell[] = Array(BOARD_SIZE).fill(null);
  const at = (col: number, row: number, p: Piece) => (board[row * COLS + col] = p);
  // Две ручные пилы рядом: первое, что делает игрок, — соединяет их в бензопилу.
  at(1, 4, { kind: 'gen', chain: 'wood', level: 1 });
  at(2, 4, { kind: 'gen', chain: 'wood', level: 1 });
  at(5, 4, { kind: 'gen', chain: 'brick', level: 1 });
  at(2, 3, { kind: 'item', chain: 'wood', level: 1 });
  at(3, 3, { kind: 'item', chain: 'wood', level: 1 });
  at(3, 5, { kind: 'item', chain: 'brick', level: 1 });
  at(4, 5, { kind: 'item', chain: 'brick', level: 2 });

  const s: GameState = {
    v: SAVE_VERSION, board, energy: ENERGY_MAX, energyTs: now, coins: 100, gems: 20, stars: 0, xp: 0, level: 1,
    orders: [], orderSeq: 0, cityDone: [], design: {}, seenIntro: [], rng: seed | 0,
    ads: { day: dayKey(now), count: 0 }, purchases: [], coinEnergyBuys: { day: dayKey(now), count: 0 },
    delivered: 0, pendingChests: 0,
  };
  // Первые заказы — лёгкие и выполнимые сразу (онбординг).
  s.orders = [
    makeOrder(s, [{ chain: 'wood', level: 2 }], 0),
    makeOrder(s, [{ chain: 'brick', level: 2 }], 1),
    makeOrder(s, [{ chain: 'wood', level: 1 }, { chain: 'brick', level: 1 }], 2),
  ];
  return s;
}

// ─── Энергия ───

export function regenEnergy(state: GameState, now: number): GameState {
  if (state.energy >= ENERGY_MAX) {
    if (state.energyTs === now) return state;
    return { ...state, energyTs: now };
  }
  const gained = Math.floor((now - state.energyTs) / ENERGY_REGEN_MS);
  if (gained <= 0) return state;
  const energy = Math.min(ENERGY_MAX, state.energy + gained);
  const energyTs = energy >= ENERGY_MAX ? now : state.energyTs + gained * ENERGY_REGEN_MS;
  return { ...state, energy, energyTs };
}

export function msToNextEnergy(state: GameState, now: number): number | null {
  if (state.energy >= ENERGY_MAX) return null;
  return Math.max(0, ENERGY_REGEN_MS - (now - state.energyTs));
}

/** Добавляет энергию сверх лимита (награды, покупки). Регенерация продолжается, только пока энергия ниже максимума. */
function addEnergy(s: GameState, amount: number, now: number) {
  const wasBelow = s.energy < ENERGY_MAX;
  s.energy += amount;
  if (s.energy >= ENERGY_MAX && wasBelow) s.energyTs = now;
}

// ─── Поле ───

/** Цепочки открываются по уровню игрока (unlockLevel в config.ts). */
export function unlockedChains(state: GameState): ChainId[] {
  return CHAIN_IDS.filter((c) => CHAINS[c].unlockLevel <= state.level);
}

function nearestEmpty(board: Cell[], from: number): number {
  const fc = from % COLS, fr = Math.floor(from / COLS);
  let best = -1, bestDist = Infinity;
  board.forEach((cell, i) => {
    if (cell) return;
    const d = Math.abs((i % COLS) - fc) + Math.abs(Math.floor(i / COLS) - fr);
    if (d < bestDist) { best = i; bestDist = d; }
  });
  return best;
}

/** Ставит инструмент 1-го уровня ближе к центру поля. Мутирует s (вызывать на клоне). */
function placeGenerator(s: GameState, chain: ChainId): GameEvent | null {
  const spot = nearestEmpty(s.board, 4 * COLS + 3);
  if (spot < 0) return null;
  s.board[spot] = { kind: 'gen', chain, level: 1 };
  return { type: 'new_generator', idx: spot, chain };
}

export function buyGenerator(state: GameState, chain: ChainId): Result {
  if (state.gems < NEW_GEN_GEM_COST) return { ok: false, error: 'not_enough_gems' };
  if (!unlockedChains(state).includes(chain)) return ok(state);
  const s = clone(state);
  const ev = placeGenerator(s, chain);
  if (!ev) return { ok: false, error: 'board_full' };
  s.gems -= NEW_GEN_GEM_COST;
  return ok(s, [ev]);
}

export function tapGenerator(state: GameState, idx: number, now: number): Result {
  const piece = state.board[idx];
  if (!piece || piece.kind !== 'gen') return ok(state);
  const s = clone(regenEnergy(state, now));
  if (s.energy < ENERGY_PER_TAP) return { ok: false, error: 'no_energy' };
  const target = nearestEmpty(s.board, idx);
  if (target < 0) return { ok: false, error: 'board_full' };
  const wasFull = s.energy >= ENERGY_MAX;
  s.energy -= ENERGY_PER_TAP;
  if (wasFull && s.energy < ENERGY_MAX) s.energyTs = now; // таймер стартует с момента траты
  const { base, bonusChance } = genSpawn(piece.level);
  const level = Math.min(maxLevel(piece.chain), base + (next(s) < bonusChance ? 1 : 0));
  s.board[target] = { kind: 'item', chain: piece.chain, level };
  return ok(s, [{ type: 'spawn', idx: target }]);
}

export function canMerge(a: Cell, b: Cell): boolean {
  if (!a || !b || a.kind !== b.kind || a.kind === 'chest' || b.kind === 'chest') return false;
  if (a.level !== b.level) return false;
  if (a.kind === 'res' && b.kind === 'res') return a.res === b.res && a.chain === b.chain && a.level < RES_MAX_LEVEL;
  if (a.kind === 'res' || b.kind === 'res') return false;
  return a.chain === b.chain && a.level < (a.kind === 'gen' ? GEN_MAX_LEVEL : maxLevel(a.chain));
}

const levelUp = (p: Piece): Piece => (p.kind === 'chest' ? p : { ...p, level: p.level + 1 });

export function dropPiece(state: GameState, from: number, to: number): Result {
  if (from === to) return ok(state);
  const src = state.board[from];
  const dst = state.board[to];
  if (!src) return ok(state);
  const s = clone(state);
  if (canMerge(src, dst)) {
    const merged = levelUp(src);
    s.board[to] = merged;
    s.board[from] = null;
    return ok(s, [{ type: 'merge', idx: to, piece: merged }]);
  }
  s.board[to] = src;
  s.board[from] = dst;
  return ok(s, [{ type: dst ? 'swap' : 'move', idx: to }]);
}

export const sellValue = (p: Piece) => (p.kind === 'item' ? 2 ** (p.level - 1) : 0);

export function sellPiece(state: GameState, idx: number): Result {
  const p = state.board[idx];
  if (!p || p.kind !== 'item') return ok(state);
  const s = clone(state);
  const coins = sellValue(p);
  s.board[idx] = null;
  s.coins += coins;
  return ok(s, [{ type: 'sold', idx, coins }, ...flushChests(s)]);
}

// ─── Сундуки и ресурсы ───

function pickWeighted<T extends string>(s: GameState, weights: Record<T, number>): T {
  const entries = Object.entries(weights) as [T, number][];
  let r = next(s) * entries.reduce((a, [, w]) => a + w, 0);
  for (const [k, w] of entries) if ((r -= w) < 0) return k;
  return entries[entries.length - 1][0];
}

/** Содержимое сундука: от 3 до 8 предметов, тип и уровень случайные. */
export function rollChest(s: GameState): Piece[] {
  const count = CHEST_MIN_ITEMS + Math.floor(next(s) * (CHEST_MAX_ITEMS - CHEST_MIN_ITEMS + 1));
  const weights = Object.fromEntries(Object.entries(RESOURCES).map(([k, d]) => [k, d.weight])) as Record<ResId, number>;
  const chains = unlockedChains(s);
  const items: Piece[] = [];
  for (let i = 0; i < count; i++) {
    const res = pickWeighted(s, weights);
    const level = next(s) < 0.2 ? 2 : 1;
    items.push(res === 'parts'
      ? { kind: 'res', res, level, chain: chains[Math.floor(next(s) * chains.length)] }
      : { kind: 'res', res, level });
  }
  return items;
}

/** Ставит на поле сундуки, которые ждали места. Мутирует s. */
function flushChests(s: GameState): GameEvent[] {
  const events: GameEvent[] = [];
  while (s.pendingChests > 0) {
    const spot = nearestEmpty(s.board, 4 * COLS + 3);
    if (spot < 0) break;
    s.board[spot] = { kind: 'chest', items: rollChest(s) };
    s.pendingChests -= 1;
    events.push({ type: 'chest', idx: spot });
  }
  return events;
}

/** Тап по сундуку: высыпает содержимое на свободные клетки, остаток остаётся в сундуке. */
export function openChest(state: GameState, idx: number): Result {
  const chest = state.board[idx];
  if (!chest || chest.kind !== 'chest') return ok(state);
  const s = clone(state);
  const items = [...chest.items];
  let placed = 0;
  // первый предмет встаёт на место сундука, если остальные поместились
  while (items.length > 1) {
    const spot = nearestEmpty(s.board, idx);
    if (spot < 0) break;
    s.board[spot] = items.shift()!;
    placed++;
  }
  if (items.length === 1) {
    s.board[idx] = items.shift()!;
    placed++;
  } else {
    s.board[idx] = { kind: 'chest', items };
    if (placed === 0) return { ok: false, error: 'board_full' };
  }
  return ok(s, [{ type: 'chest_open', idx, placed }]);
}

/** Забрать ресурс: монеты, алмазы и эликсир — на любом уровне; детали — только собранные (4/4), они становятся инструментом. */
export function collectResource(state: GameState, idx: number, now: number): Result {
  const p = state.board[idx];
  if (!p || p.kind !== 'res') return ok(state);
  const def = RESOURCES[p.res];
  if (!def.anyLevel && p.level < RES_MAX_LEVEL) return { ok: false, error: 'not_max_level' };
  const s = clone(state);
  const amount = def.rewards[p.level - 1];
  s.board[idx] = null;
  if (p.res === 'coins') s.coins += amount;
  if (p.res === 'gems') s.gems += amount;
  if (p.res === 'elixir') addEnergy(s, amount, now);
  const events: GameEvent[] = [{ type: 'collect', idx, res: p.res, amount }];
  if (p.res === 'parts' && p.chain) {
    s.board[idx] = { kind: 'gen', chain: p.chain, level: 1 };
    events.push({ type: 'new_generator', idx, chain: p.chain });
  }
  return ok(s, [...events, ...flushChests(s)]);
}

export const chestProgress = (s: GameState) => s.delivered % CHEST_EVERY;

// ─── Заказы ───

function makeOrder(s: GameState, needs: Need[], customer?: number): Order {
  const sum = needs.reduce((a, n) => a + n.level, 0);
  // посетитель, которого сейчас нет в очереди
  const busy = new Set(s.orders.map((o) => o.customer));
  const free = CUSTOMERS.map((_, i) => i).filter((i) => !busy.has(i));
  return {
    id: ++s.orderSeq,
    customer: customer ?? free[Math.floor(next(s) * free.length)],
    needs,
    coins: needs.reduce((a, n) => a + 3 * 2 ** n.level, 0),
    stars: 1 + Math.floor(sum / 5),
    xp: sum,
  };
}

export function generateOrder(s: GameState): Order {
  const chains = unlockedChains(s);
  const top = Math.min(8, 2 + Math.ceil(s.level / 2)); // растёт с уровнем игрока; 9–10 уровни изделий — не для заказов
  const count = s.level >= 3 && next(s) < 0.45 ? 2 : 1;
  const needs: Need[] = [];
  for (let i = 0; i < count; i++) {
    const chain = chains[Math.floor(next(s) * chains.length)];
    // смещение к средним уровням: среднее двух бросков
    const level = 1 + Math.floor(((next(s) + next(s)) / 2) * top);
    needs.push({ chain, level: Math.min(level, maxLevel(chain)) });
  }
  return makeOrder(s, needs);
}

/** Оплата заказа с бонусом за улучшенный участок героя. */
export const orderCoins = (s: GameState, o: Order) => Math.round(o.coins * (1 + UPGRADE_BONUS * heroUpgrades(s, o.customer)));

/** Возвращает индексы клеток, которыми можно закрыть заказ, или null. */
export function matchOrder(board: Cell[], order: Order): number[] | null {
  const used = new Set<number>();
  for (const need of order.needs) {
    const idx = board.findIndex(
      (c, i) => !used.has(i) && c?.kind === 'item' && c.chain === need.chain && c.level === need.level,
    );
    if (idx < 0) return null;
    used.add(idx);
  }
  return [...used];
}

export function fulfillOrder(state: GameState, orderId: number, now: number): Result {
  const order = state.orders.find((o) => o.id === orderId);
  if (!order) return { ok: false, error: 'cannot_fulfill' };
  const cells = matchOrder(state.board, order);
  if (!cells) return { ok: false, error: 'cannot_fulfill' };
  const s = clone(state);
  cells.forEach((i) => (s.board[i] = null));
  const coins = orderCoins(s, order);
  s.coins += coins;
  s.stars += order.stars;
  s.xp += order.xp;
  const events: GameEvent[] = [{ type: 'order_done', orderId, coins, stars: order.stars }];
  // Сундук за каждые 10 отданных изделий.
  const before = Math.floor(s.delivered / CHEST_EVERY);
  s.delivered += order.needs.length;
  s.pendingChests += Math.floor(s.delivered / CHEST_EVERY) - before;
  events.push(...applyXp(s, now));
  events.push(...flushChests(s));
  const pos = s.orders.findIndex((o) => o.id === orderId);
  s.orders.splice(pos, 1, generateOrder(s));
  while (s.orders.length < ORDERS_VISIBLE) s.orders.push(generateOrder(s));
  return ok(s, events);
}

/** Начисляет уровни за накопленный опыт. Мутирует s. */
function applyXp(s: GameState, now: number): GameEvent[] {
  const events: GameEvent[] = [];
  while (s.xp >= xpForLevel(s.level)) {
    s.xp -= xpForLevel(s.level);
    const was = unlockedChains(s);
    s.level += 1;
    addEnergy(s, LEVEL_UP_ENERGY, now);
    events.push({ type: 'level_up', level: s.level });
    // Открылась новая цепочка — ставим её инструмент; иначе случайный инструмент 1-го уровня.
    const fresh = unlockedChains(s).filter((c) => !was.includes(c));
    fresh.forEach((c) => events.push({ type: 'chain_unlocked', chain: c }));
    const chains = fresh.length ? fresh : unlockedChains(s);
    const ev = placeGenerator(s, chains[Math.floor(next(s) * chains.length)]);
    if (ev) events.push(ev);
  }
  return events;
}

// ─── Город (по схеме Gossip Harbor): места → задачи по порядку ───

export const areaUnlocked = (s: GameState, area: number) => s.level >= AREAS[area].unlockLevel;
export const areaProgress = (s: GameState, area: number) => AREAS[area].tasks.filter((t) => s.cityDone.includes(t.id)).length;
export const isAreaDone = (s: GameState, area: number) => areaProgress(s, area) >= AREAS[area].tasks.length;
export const isCityRestored = (s: GameState) => AREAS.every((_, i) => isAreaDone(s, i));
/** Индекс следующей задачи места (задачи идут строго по порядку) или -1. */
export const nextTaskIndex = (s: GameState, area: number) => AREAS[area].tasks.findIndex((t) => !s.cityDone.includes(t.id));

/** Сколько улучшений героя сделано — каждое даёт +10% к оплате его заказов. */
export function heroUpgrades(s: GameState, hero: number): number {
  const area = AREAS.find((a) => a.hero === hero);
  return area ? area.tasks.filter((t) => t.kind === 'upgrade' && s.cityDone.includes(t.id)).length : 0;
}

/** Выполнить следующую задачу места; variant — выбранный дизайн (если у задачи есть варианты). */
export function doCityTask(state: GameState, area: number, variant: number, now: number): Result {
  const a = AREAS[area];
  if (!a) return ok(state);
  if (!areaUnlocked(state, area)) return { ok: false, error: 'locked' };
  const ti = nextTaskIndex(state, area);
  if (ti < 0) return ok(state);
  const task = a.tasks[ti];
  const { currency, amount } = taskCost(area, ti);
  if (currency === 'stars' && state.stars < amount) return { ok: false, error: 'not_enough_stars' };
  if (currency === 'coins' && state.coins < amount) return { ok: false, error: 'not_enough_coins' };
  const s = clone(state);
  if (currency === 'stars') s.stars -= amount;
  else s.coins -= amount;
  s.cityDone.push(task.id);
  if (task.prop.kind !== 'clear') s.design[task.id] = Math.max(0, Math.min(2, variant)); // 3 варианта дизайна
  if (task.kind === 'upgrade') s.xp += Math.round(amount / 20);
  const areaDone = isAreaDone(s, area);
  if (areaDone) s.gems += AREA_DONE_GEMS;
  const events: GameEvent[] = [{ type: 'task_done', area, task: ti, areaDone, gems: areaDone ? AREA_DONE_GEMS : 0 }];
  return ok(s, [...events, ...applyXp(s, now), ...flushChests(s)]);
}

/** Сменить дизайн уже сделанного объекта — бесплатно, как в Gossip Harbor. */
export function setDesign(state: GameState, taskId: string, variant: number): GameState {
  if (!state.cityDone.includes(taskId)) return state;
  return { ...state, design: { ...state.design, [taskId]: variant } };
}

export function markIntroSeen(state: GameState): GameState {
  if (state.seenIntro.includes(0)) return state;
  return { ...state, seenIntro: [...state.seenIntro, 0] };
}

// ─── Монетизация (игровая сторона; оплату проверяют services/iap.ts и services/ads.ts) ───

export function rewardAd(state: GameState, now: number): Result {
  const s = clone(state);
  const day = dayKey(now);
  if (s.ads.day !== day) s.ads = { day, count: 0 };
  if (s.ads.count >= AD_DAILY_LIMIT) return { ok: false, error: 'daily_limit' };
  s.ads.count += 1;
  addEnergy(s, AD_REWARD_ENERGY, now);
  return ok(s);
}

export const adsLeft = (s: GameState, now: number) => (s.ads.day === dayKey(now) ? AD_DAILY_LIMIT - s.ads.count : AD_DAILY_LIMIT);

export function buyEnergyWithGems(state: GameState, now: number): Result {
  if (state.gems < GEM_REFILL_COST) return { ok: false, error: 'not_enough_gems' };
  const s = clone(state);
  s.gems -= GEM_REFILL_COST;
  addEnergy(s, GEM_REFILL_ENERGY, now);
  return ok(s);
}

export function buyEnergyWithCoins(state: GameState, now: number): Result {
  const s = clone(state);
  const day = dayKey(now);
  if (s.coinEnergyBuys.day !== day) s.coinEnergyBuys = { day, count: 0 };
  if (s.coinEnergyBuys.count >= COIN_ENERGY_DAILY) return { ok: false, error: 'daily_limit' };
  if (s.coins < COIN_ENERGY_COST) return { ok: false, error: 'not_enough_coins' };
  s.coins -= COIN_ENERGY_COST;
  s.coinEnergyBuys.count += 1;
  addEnergy(s, COIN_ENERGY_AMOUNT, now);
  return ok(s);
}

export const coinBuysLeft = (s: GameState, now: number) =>
  s.coinEnergyBuys.day === dayKey(now) ? COIN_ENERGY_DAILY - s.coinEnergyBuys.count : COIN_ENERGY_DAILY;

/** Начисляет содержимое оплаченного товара. Вызывать только после подтверждения от стора. */
export function grantPurchase(state: GameState, productId: string, now: number): Result {
  const p = SHOP_PRODUCTS.find((x) => x.id === productId);
  if (!p) return ok(state);
  if (p.oneTime && state.purchases.includes(p.id)) return { ok: false, error: 'already_owned' };
  const s = clone(state);
  s.gems += p.gems;
  s.coins += p.coins ?? 0;
  if (p.energy) addEnergy(s, p.energy, now);
  if (p.oneTime) s.purchases.push(p.id);
  return ok(s);
}

// ─── Миграции сохранений: при изменении GameState поднимите SAVE_VERSION и допишите шаг ───

export function migrate(raw: unknown, now: number): GameState {
  const s = raw as GameState;
  if (!s || typeof s !== 'object' || !Array.isArray(s.board) || s.board.length !== BOARD_SIZE) return createInitialState(now);
  // v1 (кафе) несовместима — начинаем заново.
  if (s.v === 1 || s.v === undefined) return createInitialState(now);
  let m = s as GameState & { chapter?: number; tasksDone?: string[] };
  // v2 → v3: появились сундуки.
  if (m.v === 2) m = { ...m, v: 3, delivered: 0, pendingChests: 0 };
  // v3 → v4 → v5: главы сюжета, потом карта города заменены городом по схеме Gossip Harbor.
  if (m.v === 3 || m.v === 4) {
    const { chapter: _c, tasksDone: _t, zones: _z, plots: _p, ...rest } = m as typeof m & { zones?: number[]; plots?: number[] };
    m = { ...rest, v: 5, cityDone: [], design: {} };
  }
  return m;
}

export { CHAINS };
