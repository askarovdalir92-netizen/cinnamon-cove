import type { Text } from '../game/types';
import type { PropSpec } from '../city/props';

// Город после шторма (за ⭐) и участки героев (за монеты).
// Чтобы добавить зону или улучшение — допишите объект в массив. Код менять не нужно.

export interface Line {
  who: 'mira' | 'agatha' | 'theo' | 'stranger' | 'lina' | 'roy' | 'sonya' | 'marco';
  text: Text;
}

export const SPEAKERS: Record<Line['who'], { icon: string; name: Text }> = {
  mira: { icon: '👷‍♀️', name: { ru: 'Мира', en: 'Mira' } },
  agatha: { icon: '👵', name: { ru: 'Агата', en: 'Agatha' } },
  theo: { icon: '🧔', name: { ru: 'Тео', en: 'Theo' } },
  lina: { icon: '👩‍🎨', name: { ru: 'Лина', en: 'Lina' } },
  roy: { icon: '👨‍✈️', name: { ru: 'Капитан Рой', en: 'Captain Roy' } },
  sonya: { icon: '👧', name: { ru: 'Соня', en: 'Sonya' } },
  stranger: { icon: '🕵️', name: { ru: 'Незнакомец', en: 'Stranger' } },
  marco: { icon: '👷', name: { ru: 'Марко', en: 'Marco' } },
};

export const INTRO: Line[] = [
  { who: 'mira', text: { ru: 'Дедушкина стройплощадка в бухте. Шторм разнёс полгорода, но инструменты целы.', en: "Grandpa's yard in the cove. The storm wrecked half the town, but the tools survived." } },
  { who: 'agatha', text: { ru: 'Ты внучка старого Бориса? Говорят, ты бросила карьеру в столице!', en: "You're old Boris's granddaughter? They say you quit your city career!" } },
  { who: 'mira', text: { ru: 'Не бросила, а начала заново. Отстрою город — улица за улицей.', en: "Not quit — started over. I'll rebuild this town street by street." } },
  { who: 'agatha', text: { ru: 'Соедини две одинаковые пилы — получишь инструмент лучше. Из двух брёвен выйдет доска.', en: 'Merge two identical saws for a better tool. Two logs make a plank.' } },
  { who: 'mira', text: { ru: 'Выполняю заказы — получаю звёзды и монеты. Звёзды — на город, монеты — на участки соседей.', en: 'Orders give stars and coins. Stars rebuild the town, coins upgrade the neighbours’ plots.' } },
];

// ─── Город по схеме Gossip Harbor ───
// Город — одна карта бухты; места — кварталы героев. На карте стоят сломанные объекты, у квартала — список задач.
// Задачи идут по порядку: сюжетные (⭐, с диалогом) чередуются с улучшениями героя (монеты, 100–600).
// Выполненная задача строит объект на карте; игрок выбирает дизайн из 3 вариантов и может сменить его позже.

export interface CityTask {
  id: string;
  kind: 'story' | 'upgrade'; // story — за ⭐, upgrade — улучшение героя за монеты
  title: Text;
  prop: PropSpec; // объект на карте: где стоит и как рисуется (src/city/props.tsx)
  dialogue?: Line[];
}

export interface Area {
  id: string;
  name: Text;
  hero: number; // индекс в CUSTOMERS — чей это участок
  label: [number, number]; // где на карте стоит табличка квартала (клетки)
  unlockLevel: number;
  difficulty: number; // 0–6, влияет на цены улучшений
  tasks: CityTask[];
}

export const UPGRADE_BONUS = 0.1; // +10% к оплате заказов героя за каждое его улучшение
export const AREA_DONE_GEMS = 10;

export const AREAS: Area[] = [
  {
    id: 'house', hero: 0, label: [7, 9.5], unlockLevel: 1, difficulty: 0,
    name: { ru: 'Дом Агаты', en: 'Agatha\'s house' },
    tasks: [
      { id: 'house_clear', kind: 'story', title: { ru: 'Расчистить завалы', en: 'Clear the rubble' }, prop: { kind: 'clear', x: 8, y: 11, w: 2, d: 2 }, dialogue: [{ who: 'mira', text: { ru: 'Под завалом — дедушкин чертёж с надписью «Маяк. Не трогать».', en: 'Under the rubble — Grandpa’s blueprint: “Lighthouse. Do not touch.”' } }] },
      { id: 'house_flowers', kind: 'upgrade', title: { ru: 'Клумба', en: 'Flowerbed' }, prop: { kind: 'flowerbed', x: 4, y: 11 } },
      { id: 'house_home', kind: 'story', title: { ru: 'Починить дом', en: 'Fix the house' }, prop: { kind: 'building', x: 5, y: 5, w: 4, d: 3, floors: 2, roof: 'gable' }, dialogue: [{ who: 'agatha', text: { ru: 'Сухо! Двадцать лет не спала под целой крышей. Спасибо, милая.', en: 'Dry at last! Twenty years without a proper roof. Thank you, dear.' } }] },
      { id: 'house_bench', kind: 'upgrade', title: { ru: 'Скамейка', en: 'Bench' }, prop: { kind: 'bench', x: 10, y: 9 } },
      { id: 'house_hens', kind: 'upgrade', title: { ru: 'Курятник', en: 'Hen house' }, prop: { kind: 'building', x: 1, y: 8, w: 2, d: 2, floors: 1, roof: 'gable' } },
      { id: 'house_garden', kind: 'story', title: { ru: 'Разбить сад', en: 'Plant a garden' }, prop: { kind: 'grove', x: 2, y: 3 }, dialogue: [{ who: 'agatha', text: { ru: 'Твой дед сажал здесь розы. Он многое скрывал, но розы любил честно.', en: 'Your grandpa planted roses here. He hid a lot, but he loved roses honestly.' } }] },
      { id: 'house_gazebo', kind: 'upgrade', title: { ru: 'Беседка', en: 'Gazebo' }, prop: { kind: 'gazebo', x: 10, y: 5 } },
      { id: 'house_orchard', kind: 'upgrade', title: { ru: 'Фруктовое дерево', en: 'Fruit tree' }, prop: { kind: 'fruit', x: 3, y: 14 } },
    ],
  },
  {
    id: 'pier', hero: 1, label: [9, 31], unlockLevel: 2, difficulty: 2,
    name: { ru: 'Причал Тео', en: 'Theo\'s pier' },
    tasks: [
      { id: 'pier_wreck', kind: 'story', title: { ru: 'Собрать обломки', en: 'Collect the wreckage' }, prop: { kind: 'clear', x: 9, y: 33, w: 2, d: 2 }, dialogue: [{ who: 'theo', text: { ru: 'Я Тео, рыбак. Помогу с досками. Только не спрашивай про маяк.', en: "I'm Theo, I fish. I'll help with planks. Just don't ask about the lighthouse." } }] },
      { id: 'pier_gear', kind: 'upgrade', title: { ru: 'Снасти', en: 'Fishing gear' }, prop: { kind: 'nets', x: 5, y: 32 } },
      { id: 'pier_deck', kind: 'story', title: { ru: 'Настелить причал', en: 'Lay the pier' }, prop: { kind: 'pier', x: 11, y: 37, w: 1.6, d: 6 }, dialogue: [{ who: 'mira', text: { ru: 'Под настилом — дедушкин ящик. Внутри записка: «Не доверяй маяку».', en: "Under the deck — Grandpa's box. A note inside: “Don't trust the lighthouse.”" } }] },
      { id: 'pier_smoke', kind: 'upgrade', title: { ru: 'Коптильня', en: 'Smokehouse' }, prop: { kind: 'building', x: 3, y: 35, w: 2, d: 2, floors: 1, roof: 'gable' } },
      { id: 'pier_lamp', kind: 'upgrade', title: { ru: 'Фонарь', en: 'Lantern' }, prop: { kind: 'lamp', x: 13.5, y: 35 } },
      { id: 'pier_boats', kind: 'story', title: { ru: 'Вернуть корабли', en: 'Bring the ships back' }, prop: { kind: 'boat', x: 16, y: 45, w: 2 }, dialogue: [{ who: 'roy', text: { ru: 'Капитан Рой. Мои шхуны снова у причала — с меня магазин в порту!', en: 'Captain Roy. My boats are back at the pier — I owe you!' } }] },
      { id: 'pier_barrels', kind: 'upgrade', title: { ru: 'Бочки', en: 'Barrels' }, prop: { kind: 'barrels', x: 7, y: 37 } },
      { id: 'pier_ring', kind: 'upgrade', title: { ru: 'Спасательный круг', en: 'Life ring' }, prop: { kind: 'buoy', x: 8, y: 45 } },
    ],
  },
  {
    id: 'school', hero: 4, label: [19, 7], unlockLevel: 4, difficulty: 1,
    name: { ru: 'Школа Сони', en: 'Sonya\'s school' },
    tasks: [
      { id: 'school_walls', kind: 'story', title: { ru: 'Укрепить стены', en: 'Reinforce the walls' }, prop: { kind: 'clear', x: 21, y: 9, w: 2, d: 2 }, dialogue: [{ who: 'sonya', text: { ru: 'А когда будут уроки? Я соскучилась! Ну… немножко.', en: 'When do lessons start? I miss them! Well… a little.' } }] },
      { id: 'school_kite', kind: 'upgrade', title: { ru: 'Воздушный змей', en: 'Kite' }, prop: { kind: 'flag', x: 15, y: 8 } },
      { id: 'school_building', kind: 'story', title: { ru: 'Отремонтировать школу', en: 'Repair the school' }, prop: { kind: 'building', x: 16, y: 2, w: 6, d: 4, floors: 2, roof: 'hip' }, dialogue: [{ who: 'lina', text: { ru: 'Я Лина, архитектор. Твой дед строил маяк вместе с мэром. Потом они рассорились.', en: "I'm Lina, an architect. Your grandpa built the lighthouse with the mayor. Then they fell out." } }] },
      { id: 'school_slide', kind: 'upgrade', title: { ru: 'Горка', en: 'Slide' }, prop: { kind: 'playset', x: 24, y: 5 } },
      { id: 'school_ball', kind: 'upgrade', title: { ru: 'Спортплощадка', en: 'Sports ground' }, prop: { kind: 'court', x: 17, y: 9, w: 4, d: 3 } },
      { id: 'school_library', kind: 'story', title: { ru: 'Открыть библиотеку', en: 'Open the library' }, prop: { kind: 'building', x: 24, y: 0.5, w: 3, d: 3, floors: 1, roof: 'flat' }, dialogue: [{ who: 'sonya', text: { ru: 'В архиве школы есть фото маяка. На нём дедушка и человек в шляпе!', en: 'The school archive has a lighthouse photo. Grandpa and a man in a hat!' } }] },
      { id: 'school_carousel', kind: 'upgrade', title: { ru: 'Карусель', en: 'Carousel' }, prop: { kind: 'carousel', x: 22, y: 13 } },
      { id: 'school_sandbox', kind: 'upgrade', title: { ru: 'Песочница', en: 'Sandbox' }, prop: { kind: 'sandbox', x: 14.5, y: 11.5 } },
    ],
  },
  {
    id: 'square', hero: 2, label: [13, 14], unlockLevel: 6, difficulty: 3,
    name: { ru: 'Площадь Лины', en: 'Lina\'s square' },
    tasks: [
      { id: 'square_pave', kind: 'story', title: { ru: 'Вымостить площадь', en: 'Pave the square' }, prop: { kind: 'plaza', x: 11, y: 15, w: 5, d: 5 }, dialogue: [{ who: 'marco', text: { ru: 'Под брусчаткой нашли старую капсулу времени. На ней знак маяка.', en: 'Under the paving — an old time capsule. With the lighthouse mark.' } }] },
      { id: 'square_easel', kind: 'upgrade', title: { ru: 'Мольберт', en: 'Easel' }, prop: { kind: 'kiosk', x: 9, y: 13 } },
      { id: 'square_fountain', kind: 'story', title: { ru: 'Запустить фонтан', en: 'Start the fountain' }, prop: { kind: 'fountain', x: 13.5, y: 17.5 }, dialogue: [{ who: 'sonya', text: { ru: 'Фонтан работает! Можно я загадаю желание? Хочу, чтобы маяк снова светил.', en: 'The fountain works! Can I make a wish? I wish the lighthouse would shine again.' } }] },
      { id: 'square_lamps', kind: 'upgrade', title: { ru: 'Фонари', en: 'Street lamps' }, prop: { kind: 'lamp', x: 16.2, y: 15 } },
      { id: 'square_sculpt', kind: 'upgrade', title: { ru: 'Скульптура', en: 'Sculpture' }, prop: { kind: 'statue', x: 11, y: 19 } },
      { id: 'square_stage', kind: 'story', title: { ru: 'Поставить сцену', en: 'Build a stage' }, prop: { kind: 'stage', x: 17, y: 18 }, dialogue: [{ who: 'roy', text: { ru: 'Праздник на площади! Такого не было со времён твоего деда.', en: "A festival in the square! Not seen since your grandpa's day." } }] },
      { id: 'square_plants', kind: 'upgrade', title: { ru: 'Цветы в кадках', en: 'Potted plants' }, prop: { kind: 'planters', x: 15, y: 21 } },
      { id: 'square_gallery', kind: 'upgrade', title: { ru: 'Галерея', en: 'Gallery' }, prop: { kind: 'building', x: 6, y: 16, w: 3, d: 4, floors: 2, roof: 'flat' } },
    ],
  },
  {
    id: 'market', hero: 6, label: [37, 11], unlockLevel: 8, difficulty: 4,
    name: { ru: 'Рынок Марко', en: 'Marco\'s market' },
    tasks: [
      { id: 'market_stalls', kind: 'story', title: { ru: 'Поставить палатки', en: 'Put up stalls' }, prop: { kind: 'clear', x: 36, y: 13, w: 2, d: 2 }, dialogue: [{ who: 'agatha', text: { ru: 'Этот человек в шляпе приходил и к Борису. Перед тем как стройку маяка остановили.', en: 'That man in the hat visited Boris too. Right before the lighthouse works stopped.' } }] },
      { id: 'market_tools', kind: 'upgrade', title: { ru: 'Инструментальная', en: 'Tool room' }, prop: { kind: 'building', x: 33, y: 8, w: 2, d: 2, floors: 1, roof: 'gable' } },
      { id: 'market_shops', kind: 'story', title: { ru: 'Отстроить лавки', en: 'Build the shops' }, prop: { kind: 'building', x: 36, y: 4, w: 5, d: 3, floors: 2, roof: 'gable' }, dialogue: [{ who: 'theo', text: { ru: 'На рынке снова пахнет рыбой и хлебом. Город оживает.', en: 'The market smells of fish and bread again. The town is coming alive.' } }] },
      { id: 'market_fence', kind: 'upgrade', title: { ru: 'Ограждение', en: 'Fencing' }, prop: { kind: 'fence', x: 32.5, y: 12 } },
      { id: 'market_truck', kind: 'upgrade', title: { ru: 'Грузовик', en: 'Truck' }, prop: { kind: 'truck', x: 40, y: 10 } },
      { id: 'market_fair', kind: 'story', title: { ru: 'Устроить ярмарку', en: 'Hold a fair' }, prop: { kind: 'tents', x: 35, y: 16.5 }, dialogue: [{ who: 'lina', text: { ru: 'Весь город пришёл! Даже мэр. Говорит, хочет с тобой поговорить.', en: 'The whole town came! Even the mayor. He wants to talk to you.' } }] },
      { id: 'market_crane', kind: 'upgrade', title: { ru: 'Кран', en: 'Crane' }, prop: { kind: 'crane', x: 44, y: 7 } },
      { id: 'market_office', kind: 'upgrade', title: { ru: 'Офис', en: 'Office' }, prop: { kind: 'building', x: 40, y: 13, w: 3, d: 3, floors: 4, roof: 'flat' } },
    ],
  },
  {
    id: 'club', hero: 3, label: [30, 25], unlockLevel: 10, difficulty: 5,
    name: { ru: 'Мост и яхт-клуб Роя', en: 'Roy\'s bridge & yacht club' },
    tasks: [
      { id: 'club_piers', kind: 'story', title: { ru: 'Поставить опоры', en: 'Raise the piers' }, prop: { kind: 'clear', x: 27, y: 26, w: 2, d: 2 }, dialogue: [{ who: 'marco', text: { ru: 'Марко, прораб. Опоры встанут — но бетона нужно много.', en: 'Marco, foreman. The piers will stand — but we need lots of concrete.' } }] },
      { id: 'club_wheel', kind: 'upgrade', title: { ru: 'Штурвал', en: 'Ship wheel' }, prop: { kind: 'flag', x: 30, y: 21.5 } },
      { id: 'club_span', kind: 'story', title: { ru: 'Уложить пролёт моста', en: 'Lay the bridge span' }, prop: { kind: 'bridge', x: 22.5, y: 23, w: 5.5, d: 1.6 }, dialogue: [{ who: 'stranger', text: { ru: 'Хороший мост. Жаль будет, если с ним что-то случится.', en: 'Nice bridge. Shame if something happened to it.' } }] },
      { id: 'club_scope', kind: 'upgrade', title: { ru: 'Телескоп', en: 'Telescope' }, prop: { kind: 'telescope', x: 32, y: 23 } },
      { id: 'club_rescue', kind: 'upgrade', title: { ru: 'Спасстанция', en: 'Rescue station' }, prop: { kind: 'building', x: 29, y: 28, w: 2, d: 2, floors: 1, roof: 'gable' } },
      { id: 'club_lights', kind: 'story', title: { ru: 'Зажечь фонари', en: 'Light the lamps' }, prop: { kind: 'lamp', x: 28.6, y: 22.4 }, dialogue: [{ who: 'mira', text: { ru: 'Мост стоит. А тот в шляпе всё время смотрит на маяк…', en: 'The bridge stands. And the man in the hat keeps watching the lighthouse…' } }] },
      { id: 'club_yacht', kind: 'upgrade', title: { ru: 'Яхта', en: 'Yacht' }, prop: { kind: 'boat', x: 30, y: 42 } },
      { id: 'club_cup', kind: 'upgrade', title: { ru: 'Кубок регаты', en: 'Regatta cup' }, prop: { kind: 'statue', x: 33, y: 27 } },
    ],
  },
  {
    id: 'lighthouse', hero: 5, label: [38, 30], unlockLevel: 12, difficulty: 6,
    name: { ru: 'Маяк', en: 'Lighthouse' },
    tasks: [
      { id: 'lighthouse_road', kind: 'story', title: { ru: 'Проложить дорогу', en: 'Lay the road' }, prop: { kind: 'clear', x: 37, y: 31, w: 2, d: 2 }, dialogue: [{ who: 'mira', text: { ru: 'Дорога к маяку готова. Пора узнать, что скрывал дедушка.', en: 'The road to the lighthouse is ready. Time to learn what Grandpa hid.' } }] },
      { id: 'lighthouse_crates', kind: 'upgrade', title: { ru: 'Ящики', en: 'Crates' }, prop: { kind: 'crates', x: 35, y: 34 } },
      { id: 'lighthouse_door', kind: 'story', title: { ru: 'Вскрыть дверь маяка', en: 'Open the lighthouse door' }, prop: { kind: 'lighthouse', x: 42.5, y: 33.5 }, dialogue: [
        { who: 'stranger', text: { ru: 'Ты не должна была сюда приходить, Мира.', en: "You shouldn't have come here, Mira." } },
        { who: 'mira', text: { ru: 'Откуда вы знаете моё имя?', en: 'How do you know my name?' } },
      ] },
      { id: 'lighthouse_locks', kind: 'upgrade', title: { ru: 'Замки', en: 'Locks' }, prop: { kind: 'fence', x: 37, y: 36.5 } },
      { id: 'lighthouse_archive', kind: 'upgrade', title: { ru: 'Архив', en: 'Archive' }, prop: { kind: 'building', x: 40, y: 28.5, w: 2, d: 2, floors: 1, roof: 'flat' } },
      { id: 'lighthouse_beacon', kind: 'story', title: { ru: 'Зажечь маяк', en: 'Light the beacon' }, prop: { kind: 'beacon', x: 42.5, y: 33.5 }, dialogue: [
        { who: 'stranger', text: { ru: 'Я знаю о твоей семье больше, чем ты. Маяк горит — значит, они вернутся.', en: 'I know more about your family than you do. The beacon is lit — so they will return.' } },
        { who: 'mira', text: { ru: 'Кто «они»?.. Продолжение — в следующем обновлении.', en: 'Who are “they”?.. To be continued in the next update.' } },
      ] },
      { id: 'lighthouse_room', kind: 'upgrade', title: { ru: 'Тайная комната', en: 'Secret room' }, prop: { kind: 'hatch', x: 43.5, y: 37 } },
      { id: 'lighthouse_map', kind: 'upgrade', title: { ru: 'Карта маяка', en: 'Lighthouse map' }, prop: { kind: 'flag', x: 39, y: 34.5 } },
    ],
  },
];

/** Цена сюжетной задачи в звёздах: растёт с номером места и задачи. */
export const storyCost = (area: number, storyIndex: number) => 3 + area * 2 + storyIndex * 2;

/**
 * Цена улучшения героя: 100–600 монет. Растёт со сложностью места и номером улучшения,
 * плюс фиксированный «случайный» разброс ±100, поэтому порядок цен не строго по возрастанию.
 */
export function upgradeCost(area: Area, upgradeIndex: number): number {
  const base = 110 + upgradeIndex * 70 + area.difficulty * 35;
  const hash = Math.abs(Math.sin((area.hero + 1) * 12.9898 + (upgradeIndex + 1) * 78.233) * 43758.5453) % 1;
  const jitter = Math.round((hash - 0.5) * 200);
  return Math.min(600, Math.max(100, Math.round((base + jitter) / 10) * 10));
}

/** Цена задачи: ⭐ для сюжетной, монеты для улучшения. */
export function taskCost(areaIdx: number, taskIdx: number): { currency: 'stars' | 'coins'; amount: number } {
  const area = AREAS[areaIdx];
  const task = area.tasks[taskIdx];
  const nth = area.tasks.slice(0, taskIdx).filter((t) => t.kind === task.kind).length;
  return task.kind === 'story'
    ? { currency: 'stars', amount: storyCost(areaIdx, nth) }
    : { currency: 'coins', amount: upgradeCost(area, nth) };
}
