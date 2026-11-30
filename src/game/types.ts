export type Lang = 'ru' | 'en';
export type Text = Record<Lang, string>;

export type ChainId =
  | 'wood' | 'brick' | 'metal' | 'glass' | 'paint'
  | 'roads' | 'electric' | 'plumbing' | 'garden' | 'concrete'
  | 'roofing' | 'tiles' | 'interior' | 'transport' | 'port';

/** Ресурсы из сундука: копятся слиянием до 4-го уровня, потом забираются тапом. */
export type ResId = 'coins' | 'gems' | 'elixir' | 'parts';

export type Piece =
  | { kind: 'item'; chain: ChainId; level: number }
  | { kind: 'gen'; chain: ChainId; level: number } // источник (инструмент), улучшается слиянием
  | { kind: 'res'; res: ResId; level: number; chain?: ChainId } // chain — только у деталей
  | { kind: 'chest'; items: Piece[] }; // оставшееся содержимое сундука

export type Cell = Piece | null;

export interface Need {
  chain: ChainId;
  level: number;
}

export interface Order {
  id: number;
  customer: number; // индекс в CUSTOMERS
  needs: Need[];
  coins: number;
  stars: number;
  xp: number;
}

export interface GameState {
  v: number; // версия схемы сохранения
  board: Cell[];
  energy: number;
  energyTs: number; // момент последнего начисления энергии, ms
  coins: number;
  gems: number;
  stars: number;
  xp: number;
  level: number;
  orders: Order[];
  orderSeq: number;
  cityDone: string[]; // id выполненных задач города
  design: Record<string, number>; // выбранный вариант дизайна по id задачи
  seenIntro: number[]; // [0] — вступление показано
  rng: number; // seed для детерминированного рандома
  ads: { day: string; count: number };
  purchases: string[]; // разовые покупки (starter pack и т.п.)
  coinEnergyBuys: { day: string; count: number };
  delivered: number; // всего отдано изделий — каждые 10 дают сундук
  pendingChests: number; // сундуки, которым не хватило места на поле
}

export type GameError =
  | 'no_energy'
  | 'board_full'
  | 'not_enough_stars'
  | 'not_enough_gems'
  | 'not_enough_coins'
  | 'daily_limit'
  | 'cannot_fulfill'
  | 'already_owned'
  | 'not_max_level'
  | 'locked';

export type GameEvent =
  | { type: 'spawn'; idx: number }
  | { type: 'merge'; idx: number; piece: Piece }
  | { type: 'new_generator'; idx: number; chain: ChainId }
  | { type: 'chain_unlocked'; chain: ChainId }
  | { type: 'chest'; idx: number }
  | { type: 'chest_open'; idx: number; placed: number }
  | { type: 'collect'; idx: number; res: ResId; amount: number }
  | { type: 'move'; idx: number }
  | { type: 'swap'; idx: number }
  | { type: 'order_done'; orderId: number; coins: number; stars: number }
  | { type: 'level_up'; level: number }
  | { type: 'task_done'; area: number; task: number; areaDone: boolean; gems: number }
  | { type: 'sold'; idx: number; coins: number };

export type Result =
  | { ok: true; state: GameState; events: GameEvent[] }
  | { ok: false; error: GameError };
