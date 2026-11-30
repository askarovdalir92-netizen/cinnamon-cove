import { describe, expect, it } from 'vitest';
import { BOARD_SIZE, ENERGY_MAX, ENERGY_REGEN_MS, AD_DAILY_LIMIT, CHAINS, CHAIN_IDS } from '../src/game/config';
import { AREAS, taskCost, upgradeCost } from '../src/content/city';
import { variantNames } from '../src/city/props';
import {
  doCityTask, setDesign, nextTaskIndex, orderCoins, createInitialState, dropPiece, fulfillOrder, grantPurchase, matchOrder, regenEnergy, rewardAd,
  sellPiece, tapGenerator, unlockedChains, buyGenerator, openChest, collectResource, rollChest, migrate, canMerge,
} from '../src/game/engine';
import type { GameState, Result } from '../src/game/types';

const T0 = Date.parse('2026-11-24T10:00:00Z');
const okState = (r: Result): GameState => {
  if (!r.ok) throw new Error(r.error);
  return r.state;
};
const genIdx = (s: GameState, chain: string) => s.board.findIndex((c) => c?.kind === 'gen' && c.chain === chain);

describe('board', () => {
  it('starts with two generators and three doable orders', () => {
    const s = createInitialState(T0, 42);
    expect(s.board).toHaveLength(BOARD_SIZE);
    expect(genIdx(s, 'wood')).toBeGreaterThanOrEqual(0);
    expect(genIdx(s, 'brick')).toBeGreaterThanOrEqual(0);
    expect(s.orders).toHaveLength(3);
  });

  it('generator spends energy and spawns an item', () => {
    const s = createInitialState(T0, 1);
    const r = tapGenerator(s, genIdx(s, 'wood'), T0);
    const n = okState(r);
    expect(n.energy).toBe(ENERGY_MAX - 1);
    const filled = (x: GameState) => x.board.filter((c) => c?.kind === 'item').length;
    expect(filled(n)).toBe(filled(s) + 1);
  });

  it('merges two equal items into the next level', () => {
    const s = createInitialState(T0, 1);
    const a = s.board.findIndex((c) => c?.kind === 'item' && c.chain === 'wood');
    const b = s.board.findIndex((c, i) => i !== a && c?.kind === 'item' && c.chain === 'wood');
    const n = okState(dropPiece(s, a, b));
    expect(n.board[b]).toEqual({ kind: 'item', chain: 'wood', level: 2 });
    expect(n.board[a]).toBeNull();
  });

  it('swaps different items and moves into empty cells', () => {
    const s = createInitialState(T0, 1);
    const empty = s.board.findIndex((c) => c === null);
    const item = s.board.findIndex((c) => c?.kind === 'item');
    const n = okState(dropPiece(s, item, empty));
    expect(n.board[empty]).toEqual(s.board[item]);
    expect(n.board[item]).toBeNull();
  });

  it('reports a full board', () => {
    const s = createInitialState(T0, 1);
    s.board = s.board.map((c) => c ?? { kind: 'item', chain: 'metal', level: 10 });
    const r = tapGenerator(s, genIdx(s, 'wood'), T0);
    expect(r).toEqual({ ok: false, error: 'board_full' });
  });

  it('sells items for coins', () => {
    const s = createInitialState(T0, 1);
    const idx = s.board.findIndex((c) => c?.kind === 'item' && c.level === 2);
    const n = okState(sellPiece(s, idx));
    expect(n.coins).toBe(s.coins + 2);
  });
});

describe('tools (generators)', () => {
  it('merges two equal tools into the next level, up to 8', () => {
    const s = createInitialState(T0, 1);
    const [a, b] = s.board.flatMap((c, i) => (c?.kind === 'gen' && c.chain === 'wood' ? [i] : []));
    const n = okState(dropPiece(s, a, b));
    expect(n.board[b]).toEqual({ kind: 'gen', chain: 'wood', level: 2 });
    expect(n.board[a]).toBeNull();
    const top = { ...s, board: s.board.map((c) => (c?.kind === 'gen' && c.chain === 'wood' ? { ...c, level: 8 } : c)) };
    expect(okState(dropPiece(top, a, b)).board[a]).toEqual({ kind: 'gen', chain: 'wood', level: 8 }); // swap, no merge
  });

  it('does not merge a tool with an item', () => {
    const s = createInitialState(T0, 1);
    s.board[0] = { kind: 'item', chain: 'wood', level: 1 };
    const g = genIdx(s, 'wood');
    expect(okState(dropPiece(s, 0, g)).board[0]?.kind).toBe('gen');
  });

  it('higher tools produce higher items', () => {
    let s = createInitialState(T0, 3);
    const g = genIdx(s, 'wood');
    s.board[g] = { kind: 'gen', chain: 'wood', level: 8 };
    const levels: number[] = [];
    for (let i = 0; i < 30; i++) {
      const r = okState(tapGenerator({ ...s, energy: 100 }, g, T0));
      const e = r.board.findIndex((c, k) => c && !s.board[k]);
      levels.push((r.board[e] as { level: number }).level);
      s = { ...s, rng: r.rng };
    }
    expect(Math.min(...levels)).toBe(3);
    expect(Math.max(...levels)).toBe(4);
  });

  it('sells a new tool for gems and gives one on level up', () => {
    const s = { ...createInitialState(T0, 1), gems: 30 };
    const n = okState(buyGenerator(s, 'brick'));
    expect(n.gems).toBe(5);
    expect(n.board.filter((c) => c?.kind === 'gen').length).toBe(4);
    expect(buyGenerator(n, 'brick')).toEqual({ ok: false, error: 'not_enough_gems' });
  });

  it('level up places a new level-1 tool', () => {
    const s = { ...createInitialState(T0, 1), xp: 17 };
    const a = s.board.findIndex((c) => c?.kind === 'item' && c.chain === 'brick' && c.level === 2);
    const order = s.orders.find((o) => o.needs.length === 1 && o.needs[0].chain === 'brick')!;
    const r = fulfillOrder(s, order.id, T0);
    expect(a).toBeGreaterThanOrEqual(0);
    if (!r.ok) throw new Error(r.error);
    expect(r.events.some((e) => e.type === 'level_up')).toBe(true);
    expect(r.state.board.filter((c) => c?.kind === 'gen').length).toBe(4);
  });
});

describe('energy', () => {
  it('regenerates over time, capped at max', () => {
    const s = { ...createInitialState(T0, 1), energy: 10, energyTs: T0 };
    expect(regenEnergy(s, T0 + ENERGY_REGEN_MS * 5 + 100).energy).toBe(15);
    expect(regenEnergy(s, T0 + ENERGY_REGEN_MS * 1000).energy).toBe(ENERGY_MAX);
  });

  it('blocks taps without energy', () => {
    const s = { ...createInitialState(T0, 1), energy: 0, energyTs: T0 };
    expect(tapGenerator(s, genIdx(s, 'wood'), T0)).toEqual({ ok: false, error: 'no_energy' });
  });

  it('limits rewarded ads per day', () => {
    let s = createInitialState(T0, 1);
    for (let i = 0; i < AD_DAILY_LIMIT; i++) s = okState(rewardAd(s, T0));
    expect(rewardAd(s, T0)).toEqual({ ok: false, error: 'daily_limit' });
    expect(rewardAd(s, T0 + 86_400_000).ok).toBe(true);
  });
});

describe('orders and story', () => {
  it('fulfils an order, pays out and refills the queue', () => {
    let s = createInitialState(T0, 1);
    const a = s.board.findIndex((c) => c?.kind === 'item' && c.chain === 'wood');
    const b = s.board.findIndex((c, i) => i !== a && c?.kind === 'item' && c.chain === 'wood');
    s = okState(dropPiece(s, a, b)); // plank lvl 2 for the first order
    const order = s.orders[0];
    expect(matchOrder(s.board, order)).not.toBeNull();
    const n = okState(fulfillOrder(s, order.id, T0));
    expect(n.coins).toBe(s.coins + order.coins);
    expect(n.stars).toBe(s.stars + order.stars);
    expect(n.orders).toHaveLength(3);
    expect(n.orders.find((o) => o.id === order.id)).toBeUndefined();
  });

  it('city tasks go in order, alternating stars and coins', () => {
    let s = { ...createInitialState(T0, 1), stars: 100, coins: 5000 };
    const a = AREAS[0];
    expect(nextTaskIndex(s, 0)).toBe(0);
    s = okState(doCityTask(s, 0, 0, T0)); // расчистка за ⭐
    expect(s.stars).toBe(100 - taskCost(0, 0).amount);
    s = okState(doCityTask(s, 0, 2, T0)); // клумба за монеты, дизайн C
    expect(s.coins).toBe(5000 - taskCost(0, 1).amount);
    expect(s.design[a.tasks[1].id]).toBe(2);
    expect(nextTaskIndex(s, 0)).toBe(2);
  });

  it('rejects locked areas and missing currency', () => {
    const s = createInitialState(T0, 1);
    expect(doCityTask({ ...s, stars: 100 }, 6, 0, T0)).toEqual({ ok: false, error: 'locked' });
    expect(doCityTask(s, 0, 0, T0)).toEqual({ ok: false, error: 'not_enough_stars' });
  });

  it('generated orders stay solvable over a long session', () => {
    let s = { ...createInitialState(T0, 7), level: 12 };
    for (let i = 0; i < 200; i++) {
      const o = s.orders[0];
      for (const n of o.needs) {
        expect(n.level).toBeGreaterThanOrEqual(1);
        expect(n.level).toBeLessThanOrEqual(8);
        expect(unlockedChains(s)).toContain(n.chain);
      }
      s.board = s.board.map(() => null);
      o.needs.forEach((n, k) => (s.board[k] = { kind: 'item', ...n }));
      s = okState(fulfillOrder(s, o.id, T0));
    }
  });
});

describe('purchases', () => {
  it('grants starter pack once', () => {
    let s = createInitialState(T0, 1);
    s = okState(grantPurchase(s, 'starter_pack', T0));
    expect(s.gems).toBe(120);
    expect(grantPurchase(s, 'starter_pack', T0)).toEqual({ ok: false, error: 'already_owned' });
  });
});

describe('chains', () => {
  it('has 15 chains, each with 8 tools and 10 items', () => {
    expect(CHAIN_IDS).toHaveLength(15);
    for (const c of CHAIN_IDS) {
      expect(CHAINS[c].generators).toHaveLength(8);
      expect(CHAINS[c].items).toHaveLength(10);
    }
  });

  it('unlocks chains by player level and places the new tool', () => {
    const s = { ...createInitialState(T0, 1), level: 2, xp: 25 };
    expect(unlockedChains(s)).toEqual(['wood', 'brick']);
    const order = s.orders.find((o) => o.needs.length === 1 && o.needs[0].chain === 'brick')!;
    const r = fulfillOrder(s, order.id, T0);
    if (!r.ok) throw new Error(r.error);
    expect(r.state.level).toBe(3);
    expect(r.events).toContainEqual({ type: 'chain_unlocked', chain: 'metal' });
    expect(genIdx(r.state, 'metal')).toBeGreaterThanOrEqual(0);
  });
});

describe('chests and resources', () => {
  const deliver = (s: GameState) => {
    const o = s.orders[0];
    s.board = s.board.map((c) => (c?.kind === 'gen' ? c : null));
    o.needs.forEach((n, k) => (s.board[k] = { kind: 'item', ...n }));
    return okState(fulfillOrder(s, o.id, T0));
  };

  it('gives a chest for every 10 delivered items', () => {
    let s = createInitialState(T0, 5);
    while (s.delivered < 10) s = deliver(s);
    const chests = s.board.filter((c) => c?.kind === 'chest');
    expect(chests).toHaveLength(Math.floor(s.delivered / 10));
    expect(s.pendingChests).toBe(0);
  });

  it('chest holds 3–8 resources', () => {
    const s = createInitialState(T0, 9);
    for (let i = 0; i < 200; i++) {
      const items = rollChest(s);
      expect(items.length).toBeGreaterThanOrEqual(3);
      expect(items.length).toBeLessThanOrEqual(8);
      for (const p of items) {
        expect(p.kind).toBe('res');
        if (p.kind === 'res') {
          expect(['coins', 'gems', 'elixir', 'parts']).toContain(p.res);
          if (p.res === 'parts') expect(p.chain).toBeDefined();
        }
      }
    }
  });

  it('opens a chest onto the board', () => {
    const s = createInitialState(T0, 1);
    s.board[0] = { kind: 'chest', items: [
      { kind: 'res', res: 'coins', level: 1 }, { kind: 'res', res: 'coins', level: 1 }, { kind: 'res', res: 'gems', level: 1 },
    ] };
    const n = okState(openChest(s, 0));
    expect(n.board.filter((c) => c?.kind === 'res')).toHaveLength(3);
    expect(n.board.some((c) => c?.kind === 'chest')).toBe(false);
  });

  it('keeps the rest in the chest when the board is full', () => {
    const s = createInitialState(T0, 1);
    s.board = s.board.map((c) => c ?? { kind: 'item', chain: 'metal', level: 10 });
    s.board[0] = { kind: 'chest', items: [
      { kind: 'res', res: 'coins', level: 1 }, { kind: 'res', res: 'gems', level: 1 }, { kind: 'res', res: 'elixir', level: 1 },
    ] };
    s.board[1] = null;
    const n = okState(openChest(s, 0));
    expect(n.board[1]).toEqual({ kind: 'res', res: 'coins', level: 1 });
    expect(n.board[0]).toEqual({ kind: 'chest', items: [{ kind: 'res', res: 'gems', level: 1 }, { kind: 'res', res: 'elixir', level: 1 }] });
  });

  it('resources merge up to level 4 only', () => {
    const a = { kind: 'res', res: 'coins', level: 3 } as const;
    expect(canMerge(a, { ...a })).toBe(true);
    expect(canMerge({ ...a, level: 4 }, { ...a, level: 4 })).toBe(false);
    expect(canMerge(a, { kind: 'res', res: 'gems', level: 3 })).toBe(false);
    expect(canMerge({ kind: 'res', res: 'parts', level: 1, chain: 'wood' }, { kind: 'res', res: 'parts', level: 1, chain: 'brick' })).toBe(false);
  });

  it('collects coins, diamonds and elixir at any level', () => {
    const s = createInitialState(T0, 1);
    const take = (res: 'coins' | 'gems' | 'elixir', level: number) => {
      const st = { ...s, board: [...s.board] };
      st.board[0] = { kind: 'res', res, level };
      return okState(collectResource(st, 0, T0));
    };
    expect([1, 2, 3, 4].map((l) => take('coins', l).coins - s.coins)).toEqual([10, 20, 40, 80]);
    expect([1, 2, 3, 4].map((l) => take('elixir', l).energy - s.energy)).toEqual([10, 30, 50, 100]);
    expect([1, 2, 3, 4].map((l) => take('gems', l).gems - s.gems)).toEqual([1, 3, 7, 15]);
  });

  it('parts can be used only when assembled', () => {
    const s = createInitialState(T0, 1);
    s.board[0] = { kind: 'res', res: 'parts', level: 3, chain: 'wood' };
    expect(collectResource(s, 0, T0)).toEqual({ ok: false, error: 'not_max_level' });
  });

  it('parts at level 4 turn into a new tool', () => {
    const s = createInitialState(T0, 1);
    s.board[0] = { kind: 'res', res: 'parts', level: 4, chain: 'brick' };
    expect(okState(collectResource(s, 0, T0)).board[0]).toEqual({ kind: 'gen', chain: 'brick', level: 1 });
  });

  it('migrates old saves', () => {
    const s = createInitialState(T0, 1) as Partial<GameState>;
    const old: Record<string, unknown> = { ...s, v: 2, chapter: 1, tasksDone: ['c1_clear'] };
    delete old.delivered;
    delete old.pendingChests;
    delete old.cityDone;
    delete old.design;
    const m = migrate(old, T0);
    expect(m.v).toBe(5);
    expect(m.delivered).toBe(0);
    expect(m.cityDone).toEqual([]);
    expect('chapter' in m).toBe(false);
  });
});

describe('city: hero upgrades and designs', () => {
  it('upgrade prices are 100–600 and harder areas cost more', () => {
    for (const area of AREAS) for (let i = 0; i < 5; i++) {
      const c = upgradeCost(area, i);
      expect(c).toBeGreaterThanOrEqual(100);
      expect(c).toBeLessThanOrEqual(600);
    }
    const avg = (a: (typeof AREAS)[number]) => [0, 1, 2, 3, 4].reduce((x, i) => x + upgradeCost(a, i), 0) / 5;
    expect(avg(AREAS.find((a) => a.difficulty === 6)!)).toBeGreaterThan(avg(AREAS.find((a) => a.difficulty === 0)!));
  });

  it('each area has 3 story tasks and 5 hero upgrades with 3 designs', () => {
    for (const a of AREAS) {
      expect(a.tasks.filter((t) => t.kind === 'story')).toHaveLength(3);
      const ups = a.tasks.filter((t) => t.kind === 'upgrade');
      expect(ups).toHaveLength(5);
      ups.forEach((u) => expect(variantNames(u.prop.kind)).toHaveLength(3));
    }
  });

  it('hero upgrades raise that hero’s order pay; finished area gives diamonds', () => {
    let s = { ...createInitialState(T0, 1), stars: 1000, coins: 10000 };
    s = okState(doCityTask(s, 0, 0, T0));
    s = okState(doCityTask(s, 0, 0, T0)); // первое улучшение Агаты
    const order = s.orders.find((o) => o.customer === 0)!;
    expect(orderCoins(s, order)).toBe(Math.round(order.coins * 1.1));
    const gems = s.gems;
    while (nextTaskIndex(s, 0) >= 0) s = okState(doCityTask(s, 0, 1, T0));
    expect(s.gems).toBe(gems + 10);
  });

  it('design can be changed for free after the task is done', () => {
    let s = { ...createInitialState(T0, 1), stars: 100, coins: 5000 };
    s = okState(doCityTask(s, 0, 0, T0));
    s = okState(doCityTask(s, 0, 0, T0));
    const id = AREAS[0].tasks[1].id;
    const coins = s.coins;
    s = setDesign(s, id, 2);
    expect(s.design[id]).toBe(2);
    expect(s.coins).toBe(coins);
    expect(setDesign(s, AREAS[0].tasks[5].id, 1)).toBe(s); // не сделано — нельзя
  });
});
