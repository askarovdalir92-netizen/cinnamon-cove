// Карта бухты: суша, река, дороги, декоративные деревья и уже целые дома. Всё в клетках изометрической сетки.

import type { PropSpec } from './props';

/** Береговая линия (по часовой стрелке). Всё снаружи — море. */
export const LAND: [number, number][] = [
  [0, 0], [46, 0], [46, 26], [44.5, 29], [46, 33], [45, 38], [41, 40.5], [36, 39], [31, 38.5], [26, 40],
  [20, 40.5], [14, 41.5], [8, 42], [3, 43], [0, 43],
];

/** Русло реки от верхнего края к устью. */
export const RIVER: [number, number][] = [[31.5, -1], [30.5, 6], [28.5, 13], [26.2, 19], [25.2, 24], [23, 31], [21.5, 37], [20.5, 42]];

/** Дороги. */
export const ROADS: [number, number][][] = [
  [[9.5, 11], [13, 14], [18, 18.5], [22, 23.8], [28.5, 23.8], [32, 20], [35, 12], [38.5, 8]],
  [[13, 14], [16, 10], [19, 7]],
  [[13.5, 20.5], [12.5, 27], [11.5, 34], [11.8, 37]],
  [[28.5, 23.8], [33, 28], [38, 32.5], [41.5, 33.5]],
  [[1, 20], [6, 21], [12.5, 24]],
];

/** Уже целые дома горожан — чтобы город выглядел живым (не участвуют в задачах). */
export const FILLER: { spec: PropSpec; v: number }[] = [
  { spec: { kind: 'building', x: 1, y: 22, w: 3, d: 3, floors: 2, roof: 'gable' }, v: 1 },
  { spec: { kind: 'building', x: 5, y: 24, w: 3, d: 2, floors: 1, roof: 'gable' }, v: 0 },
  { spec: { kind: 'building', x: 15, y: 25, w: 3, d: 3, floors: 2, roof: 'hip' }, v: 2 },
  { spec: { kind: 'building', x: 17, y: 30, w: 2, d: 3, floors: 1, roof: 'gable' }, v: 1 },
  { spec: { kind: 'building', x: 6, y: 27, w: 2, d: 2, floors: 2, roof: 'gable' }, v: 2 },
  { spec: { kind: 'building', x: 34, y: 20, w: 3, d: 3, floors: 2, roof: 'gable' }, v: 0 },
  { spec: { kind: 'building', x: 39, y: 18, w: 3, d: 2, floors: 3, roof: 'flat' }, v: 1 },
  { spec: { kind: 'building', x: 43, y: 15, w: 2, d: 3, floors: 2, roof: 'hip' }, v: 2 },
  { spec: { kind: 'building', x: 9, y: 0.5, w: 3, d: 2, floors: 1, roof: 'gable' }, v: 1 },
];

export const TREES: [number, number, 'leaf' | 'pine'][] = [
  [0.5, 1, 'pine'], [13, 1, 'leaf'], [14, 4, 'pine'], [0.5, 5, 'leaf'], [12.5, 6.5, 'leaf'], [27, 8, 'leaf'], [28, 2, 'pine'],
  [33, 1, 'pine'], [42, 1, 'pine'], [45, 3, 'leaf'], [33, 4, 'leaf'], [44.5, 11, 'leaf'], [44, 21, 'pine'], [38, 24, 'leaf'],
  [41, 24, 'leaf'], [36, 25, 'pine'], [2, 16, 'leaf'], [4, 19, 'pine'], [10, 22, 'leaf'], [20, 21, 'leaf'], [20, 26, 'pine'],
  [1, 29, 'leaf'], [3, 32, 'pine'], [14, 31, 'leaf'], [21, 13, 'leaf'], [25, 16, 'pine'], [24, 31, 'leaf'], [33, 32, 'leaf'],
  [30, 33, 'pine'], [16, 36, 'leaf'], [1, 38, 'pine'], [19, 3, 'pine'], [8, 18, 'pine'],
];
