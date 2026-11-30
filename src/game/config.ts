import type { ChainId, ResId, Text } from './types';

// ─── Баланс. Все цифры, которые крутят геймдизайнер и аналитик, — здесь. ───

export const COLS = 7;
export const ROWS = 9;
export const BOARD_SIZE = COLS * ROWS;

export const ENERGY_MAX = 100;
export const ENERGY_REGEN_MS = 2 * 60 * 1000; // +1 энергия каждые 2 минуты
export const ENERGY_PER_TAP = 1;

export const ORDERS_VISIBLE = 3;

export const AD_REWARD_ENERGY = 25;
export const AD_DAILY_LIMIT = 5;

export const GEM_REFILL_COST = 20; // 20 💎 → +100 ⚡
export const GEM_REFILL_ENERGY = 100;

export const COIN_ENERGY_COST = 250; // 250 🪙 → +25 ⚡, не больше 3 раз в день
export const COIN_ENERGY_AMOUNT = 25;
export const COIN_ENERGY_DAILY = 3;

export const LEVEL_UP_ENERGY = 20;
export const xpForLevel = (level: number) => 10 + level * 8;

// ─── Цепочки. Эмодзи — временный арт, заменяются на PNG/WebP. ───
// Источник (инструмент) улучшается слиянием двух одинаковых: 8 уровней.
// Изделие улучшается слиянием двух одинаковых: 10 уровней.

export const GEN_MAX_LEVEL = 8;
export const ITEM_MAX_LEVEL = 10;

/** Какой уровень изделия выдаёт источник: базовый + шанс на уровень выше. */
export const genSpawn = (genLevel: number) => ({
  base: 1 + Math.floor((genLevel - 1) / 3), // ур.1–3 → 1, ур.4–6 → 2, ур.7–8 → 3
  bonusChance: 0.1 + 0.05 * (genLevel - 1), // от 10% до 45%
});

/** Новый инструмент 1-го уровня в магазине, 💎. */
export const NEW_GEN_GEM_COST = 25;

export interface ItemDef {
  icon: string;
  name: Text;
  badge?: string; // значок в углу инструмента; по умолчанию — сырьё, которое он даёт (изделие 1-го уровня)
}

export interface ChainDef {
  id: ChainId;
  title: Text;
  color: string; // оттенок фона клетки, чтобы цепочки различались на поле
  unlockLevel: number; // уровень игрока, на котором цепочка открывается
  generators: ItemDef[]; // generators[0] = уровень 1
  items: ItemDef[]; // items[0] = уровень 1
}

export const CHAINS: Record<ChainId, ChainDef> = {
  wood: {
    id: 'wood',
    title: { ru: 'Дерево', en: 'Wood' },
    color: '#e9c79a',
    unlockLevel: 1,
    generators: [
      { icon: '🪚', name: { ru: 'Ручная пила', en: 'Hand saw' } },
      { icon: '🪚', badge: '⛽', name: { ru: 'Бензопила', en: 'Chainsaw' } },
      { icon: '⚙️', name: { ru: 'Маленький станок', en: 'Small machine' } },
      { icon: '🛠️', badge: '🪚', name: { ru: 'Ленточная пилорама', en: 'Band sawmill' } },
      { icon: '🗜️', name: { ru: 'Деревообрабатывающий станок', en: 'Woodworking machine' } },
      { icon: '🏚️', badge: '🪚', name: { ru: 'Столярный цех', en: 'Joinery shop' } },
      { icon: '🌲', badge: '🪚', name: { ru: 'Лесопилка', en: 'Lumber mill' } },
      { icon: '🏭', name: { ru: 'Деревообрабатывающий комбинат', en: 'Timber plant' } },
    ],
    items: [
      { icon: '🪵', name: { ru: 'Бревно', en: 'Log' } },
      { icon: '🟫', name: { ru: 'Доска', en: 'Plank' } },
      { icon: '📏', name: { ru: 'Брус', en: 'Beam' } },
      { icon: '🪟', name: { ru: 'Оконная рама', en: 'Window frame' } },
      { icon: '🚪', name: { ru: 'Дверь', en: 'Door' } },
      { icon: '🪜', name: { ru: 'Лестница', en: 'Staircase' } },
      { icon: '🪑', name: { ru: 'Мебельный гарнитур', en: 'Furniture set' } },
      { icon: '🛖', name: { ru: 'Сруб', en: 'Log cabin' } },
      { icon: '🏠', name: { ru: 'Деревянный дом', en: 'Wooden house' } },
      { icon: '🏡', name: { ru: 'Усадьба', en: 'Manor' } },
    ],
  },
  brick: {
    id: 'brick',
    title: { ru: 'Камень', en: 'Stone' },
    color: '#e6b8a8',
    unlockLevel: 1,
    generators: [
      { icon: '⛏️', name: { ru: 'Кирка', en: 'Pickaxe' } },
      { icon: '🛒', name: { ru: 'Тачка', en: 'Wheelbarrow' } },
      { icon: '🪣', name: { ru: 'Бетономешалка', en: 'Concrete mixer' } },
      { icon: '♨️', name: { ru: 'Печь для обжига', en: 'Kiln' } },
      { icon: '🚜', name: { ru: 'Экскаватор', en: 'Excavator' } },
      { icon: '🏢', name: { ru: 'Кирпичный цех', en: 'Brick workshop' } },
      { icon: '⛰️', name: { ru: 'Карьер', en: 'Quarry' } },
      { icon: '🌆', name: { ru: 'Кирпичный завод', en: 'Brick factory' } },
    ],
    items: [
      { icon: '🪨', name: { ru: 'Камень', en: 'Stone' } },
      { icon: '🧱', name: { ru: 'Кирпич', en: 'Brick' } },
      { icon: '📦', name: { ru: 'Поддон кирпичей', en: 'Pallet of bricks' } },
      { icon: '🔲', name: { ru: 'Кладка', en: 'Masonry' } },
      { icon: '🏚', name: { ru: 'Коробка дома', en: 'House shell' } },
      { icon: '🔥', name: { ru: 'Камин', en: 'Fireplace' } },
      { icon: '🏛️', name: { ru: 'Колоннада', en: 'Colonnade' } },
      { icon: '🏰', name: { ru: 'Каменная башня', en: 'Stone tower' } },
      { icon: '🏬', name: { ru: 'Многоэтажный дом', en: 'Apartment block' } },
      { icon: '🏙️', name: { ru: 'Новый квартал', en: 'New district' } },
    ],
  },
  metal: {
    id: 'metal',
    title: { ru: 'Металл', en: 'Metal' },
    color: '#c9d3dc',
    unlockLevel: 3,
    generators: [
      { icon: '🔨', name: { ru: 'Молоток', en: 'Hammer' } },
      { icon: '⚒️', name: { ru: 'Наковальня', en: 'Anvil' } },
      { icon: '⚡', name: { ru: 'Сварочный аппарат', en: 'Welder' } },
      { icon: '🗜️', name: { ru: 'Токарный станок', en: 'Lathe' } },
      { icon: '🖥️', name: { ru: 'Станок с ЧПУ', en: 'CNC machine' } },
      { icon: '⛓️', name: { ru: 'Кузнечный цех', en: 'Forge shop' } },
      { icon: '🌋', name: { ru: 'Плавильня', en: 'Smelter' } },
      { icon: '🏗️', name: { ru: 'Сталелитейный завод', en: 'Steel mill' } },
    ],
    items: [
      { icon: '📌', name: { ru: 'Гвоздь', en: 'Nail' } },
      { icon: '🔩', name: { ru: 'Болт', en: 'Bolt' } },
      { icon: '🔗', name: { ru: 'Цепь', en: 'Chain' } },
      { icon: '📐', name: { ru: 'Уголок', en: 'Steel angle' } },
      { icon: '🪝', name: { ru: 'Крюк крана', en: 'Crane hook' } },
      { icon: '🚰', name: { ru: 'Водопровод', en: 'Plumbing' } },
      { icon: '🛞', name: { ru: 'Колесо', en: 'Wheel' } },
      { icon: '⚓', name: { ru: 'Якорь', en: 'Anchor' } },
      { icon: '🌉', name: { ru: 'Мост', en: 'Bridge' } },
      { icon: '🗼', name: { ru: 'Стальная башня', en: 'Steel tower' } },
    ],
  },
  glass: {
    id: 'glass',
    title: { ru: 'Стекло', en: 'Glass' },
    color: '#cfe8f2',
    unlockLevel: 5,
    generators: [
      { icon: '🥄', name: { ru: 'Совок для песка', en: 'Sand scoop' } },
      { icon: '🫗', name: { ru: 'Ковш', en: 'Ladle' } },
      { icon: '🕯️', name: { ru: 'Горелка', en: 'Burner' } },
      { icon: '🌡️', name: { ru: 'Плавильная печь', en: 'Melting furnace' } },
      { icon: '💨', name: { ru: 'Стеклодувный стол', en: 'Glassblowing bench' } },
      { icon: '🧪', name: { ru: 'Лаборатория стекла', en: 'Glass lab' } },
      { icon: '🌀', name: { ru: 'Стекольный цех', en: 'Glassworks' } },
      { icon: '💠', name: { ru: 'Стекольный завод', en: 'Glass factory' } },
    ],
    items: [
      { icon: '⏳', name: { ru: 'Песок', en: 'Sand' } },
      { icon: '🫙', name: { ru: 'Банка', en: 'Jar' } },
      { icon: '🥛', name: { ru: 'Стакан', en: 'Glass cup' } },
      { icon: '🍾', name: { ru: 'Бутыль', en: 'Bottle' } },
      { icon: '🔍', name: { ru: 'Линза', en: 'Lens' } },
      { icon: '🪞', name: { ru: 'Зеркало', en: 'Mirror' } },
      { icon: '🏮', name: { ru: 'Фонарь', en: 'Lantern' } },
      { icon: '💡', name: { ru: 'Люстра', en: 'Chandelier' } },
      { icon: '🔆', name: { ru: 'Витраж', en: 'Stained glass' } },
      { icon: '🌇', name: { ru: 'Стеклянный фасад', en: 'Glass facade' } },
    ],
  },
  paint: {
    id: 'paint',
    title: { ru: 'Краски', en: 'Paint' },
    color: '#f2d1e6',
    unlockLevel: 7,
    generators: [
      { icon: '🖌️', name: { ru: 'Кисть', en: 'Brush' } },
      { icon: '🖍️', name: { ru: 'Валик', en: 'Roller' } },
      { icon: '🎨', name: { ru: 'Палитра', en: 'Palette' } },
      { icon: '🛢️', name: { ru: 'Бочка краски', en: 'Paint drum' } },
      { icon: '💦', name: { ru: 'Краскопульт', en: 'Spray gun' } },
      { icon: '🧴', name: { ru: 'Колеровочная машина', en: 'Tinting machine' } },
      { icon: '🏭', name: { ru: 'Цех красок', en: 'Paint shop' } },
      { icon: '✨', name: { ru: 'Лакокрасочный завод', en: 'Paint factory' } },
    ],
    items: [
      { icon: '💧', name: { ru: 'Капля краски', en: 'Paint drop' } },
      { icon: '🫧', name: { ru: 'Пигмент', en: 'Pigment' } },
      { icon: '🥫', name: { ru: 'Банка краски', en: 'Paint can' } },
      { icon: '📃', name: { ru: 'Обои', en: 'Wallpaper' } },
      { icon: '🟥', name: { ru: 'Покрашенная стена', en: 'Painted wall' } },
      { icon: '🖼️', name: { ru: 'Картина', en: 'Painting' } },
      { icon: '🪧', name: { ru: 'Вывеска', en: 'Signboard' } },
      { icon: '🎭', name: { ru: 'Декорация', en: 'Stage set' } },
      { icon: '🌈', name: { ru: 'Мурал', en: 'Mural' } },
      { icon: '🎪', name: { ru: 'Арт-квартал', en: 'Art district' } },
    ],
  },
  roads: {
    id: 'roads',
    title: { ru: 'Дороги', en: 'Roads' },
    color: '#d9d4c7',
    unlockLevel: 9,
    generators: [
      { icon: '🧹', name: { ru: 'Метла', en: 'Broom' } },
      { icon: '🛞', name: { ru: 'Ручной каток', en: 'Hand roller' } },
      { icon: '🚧', name: { ru: 'Дорожный набор', en: 'Road kit' } },
      { icon: '🚜', name: { ru: 'Грейдер', en: 'Grader' } },
      { icon: '🚛', name: { ru: 'Асфальтовоз', en: 'Asphalt truck' } },
      { icon: '🔶', name: { ru: 'Асфальтоукладчик', en: 'Paver' } },
      { icon: '🏗️', name: { ru: 'Дорожный кран', en: 'Road crane' } },
      { icon: '🏭', name: { ru: 'Асфальтовый завод', en: 'Asphalt plant' } },
    ],
    items: [
      { icon: '⚫', name: { ru: 'Щебень', en: 'Gravel' } },
      { icon: '⬛', name: { ru: 'Асфальт', en: 'Asphalt' } },
      { icon: '🚸', name: { ru: 'Тротуар', en: 'Sidewalk' } },
      { icon: '🚦', name: { ru: 'Светофор', en: 'Traffic light' } },
      { icon: '🛑', name: { ru: 'Дорожный знак', en: 'Road sign' } },
      { icon: '🅿️', name: { ru: 'Парковка', en: 'Parking lot' } },
      { icon: '🛤️', name: { ru: 'Рельсы', en: 'Railway' } },
      { icon: '🛣️', name: { ru: 'Шоссе', en: 'Highway' } },
      { icon: '🚉', name: { ru: 'Вокзал', en: 'Station' } },
      { icon: '✈️', name: { ru: 'Аэродром', en: 'Airfield' } },
    ],
  },
  electric: {
    id: 'electric',
    title: { ru: 'Электрика', en: 'Electrics' },
    color: '#f7e9a8',
    unlockLevel: 11,
    generators: [
      { icon: '🔋', name: { ru: 'Батарейка', en: 'Battery' } },
      { icon: '🔌', name: { ru: 'Удлинитель', en: 'Extension cord' } },
      { icon: '🎛️', name: { ru: 'Электрощиток', en: 'Switchboard' } },
      { icon: '🧲', name: { ru: 'Генератор', en: 'Generator' } },
      { icon: '☀️', name: { ru: 'Солнечная панель', en: 'Solar panel' } },
      { icon: '🌬️', name: { ru: 'Ветряк', en: 'Wind turbine' } },
      { icon: '🏭', name: { ru: 'ТЭЦ', en: 'Power plant' } },
      { icon: '🌐', name: { ru: 'Энергосистема', en: 'Power grid' } },
    ],
    items: [
      { icon: '〰️', name: { ru: 'Провод', en: 'Wire' } },
      { icon: '💡', name: { ru: 'Лампочка', en: 'Light bulb' } },
      { icon: '🔦', name: { ru: 'Фонарь', en: 'Flashlight' } },
      { icon: '🔔', name: { ru: 'Звонок', en: 'Doorbell' } },
      { icon: '📟', name: { ru: 'Счётчик', en: 'Meter' } },
      { icon: '🖥️', name: { ru: 'Пульт управления', en: 'Control panel' } },
      { icon: '🚨', name: { ru: 'Сигнализация', en: 'Alarm' } },
      { icon: '📡', name: { ru: 'Антенна', en: 'Antenna' } },
      { icon: '🗼', name: { ru: 'Вышка связи', en: 'Cell tower' } },
      { icon: '🌃', name: { ru: 'Освещённый город', en: 'Lit city' } },
    ],
  },
  plumbing: {
    id: 'plumbing',
    title: { ru: 'Сантехника', en: 'Plumbing' },
    color: '#c7e2f7',
    unlockLevel: 13,
    generators: [
      { icon: '🪠', name: { ru: 'Вантуз', en: 'Plunger' } },
      { icon: '🔧', name: { ru: 'Газовый ключ', en: 'Pipe wrench' } },
      { icon: '🧰', name: { ru: 'Набор сантехника', en: 'Plumber kit' } },
      { icon: '🌀', name: { ru: 'Насос', en: 'Pump' } },
      { icon: '🕳️', name: { ru: 'Скважина', en: 'Well' } },
      { icon: '🏞️', name: { ru: 'Водохранилище', en: 'Reservoir' } },
      { icon: '🏭', name: { ru: 'Водоканал', en: 'Waterworks' } },
      { icon: '🌧️', name: { ru: 'Водоснабжение города', en: 'City water' } },
    ],
    items: [
      { icon: '💧', name: { ru: 'Вода', en: 'Water' } },
      { icon: '🧽', name: { ru: 'Губка', en: 'Sponge' } },
      { icon: '🪣', name: { ru: 'Ведро', en: 'Bucket' } },
      { icon: '🚿', name: { ru: 'Душ', en: 'Shower' } },
      { icon: '🚽', name: { ru: 'Унитаз', en: 'Toilet' } },
      { icon: '🛁', name: { ru: 'Ванна', en: 'Bathtub' } },
      { icon: '⛲', name: { ru: 'Фонтан', en: 'Fountain' } },
      { icon: '🏊', name: { ru: 'Бассейн', en: 'Pool' } },
      { icon: '🌊', name: { ru: 'Набережная', en: 'Embankment' } },
      { icon: '🏖️', name: { ru: 'Аквапарк', en: 'Water park' } },
    ],
  },
  garden: {
    id: 'garden',
    title: { ru: 'Озеленение', en: 'Greenery' },
    color: '#cdeac0',
    unlockLevel: 15,
    generators: [
      { icon: '🌱', name: { ru: 'Рассада', en: 'Seedlings' } },
      { icon: '🪴', name: { ru: 'Кашпо', en: 'Planter' } },
      { icon: '🧺', name: { ru: 'Садовая корзина', en: 'Garden basket' } },
      { icon: '✂️', name: { ru: 'Секатор', en: 'Pruner' } },
      { icon: '🚜', name: { ru: 'Мини-трактор', en: 'Mini tractor' } },
      { icon: '🏡', name: { ru: 'Теплица', en: 'Greenhouse' } },
      { icon: '🍀', name: { ru: 'Питомник', en: 'Nursery' } },
      { icon: '🗺️', name: { ru: 'Ландшафтное бюро', en: 'Landscape studio' } },
    ],
    items: [
      { icon: '🌰', name: { ru: 'Семя', en: 'Seed' } },
      { icon: '🌿', name: { ru: 'Росток', en: 'Sprout' } },
      { icon: '🌷', name: { ru: 'Цветок', en: 'Flower' } },
      { icon: '💐', name: { ru: 'Букет', en: 'Bouquet' } },
      { icon: '🌲', name: { ru: 'Ель', en: 'Fir tree' } },
      { icon: '🌳', name: { ru: 'Дуб', en: 'Oak' } },
      { icon: '🌸', name: { ru: 'Сакура', en: 'Sakura' } },
      { icon: '🏵️', name: { ru: 'Клумба', en: 'Flowerbed' } },
      { icon: '🏞️', name: { ru: 'Парк', en: 'Park' } },
      { icon: '🎡', name: { ru: 'Парк аттракционов', en: 'Amusement park' } },
    ],
  },
  concrete: {
    id: 'concrete',
    title: { ru: 'Бетон', en: 'Concrete' },
    color: '#dcdcdc',
    unlockLevel: 17,
    generators: [
      { icon: '🧤', name: { ru: 'Мастерок', en: 'Trowel' } },
      { icon: '🪣', name: { ru: 'Растворный ящик', en: 'Mortar box' } },
      { icon: '🛞', name: { ru: 'Виброплита', en: 'Plate compactor' } },
      { icon: '🚛', name: { ru: 'Автобетоносмеситель', en: 'Mixer truck' } },
      { icon: '🏗️', name: { ru: 'Бетононасос', en: 'Concrete pump' } },
      { icon: '🏭', name: { ru: 'Бетонный узел', en: 'Batch plant' } },
      { icon: '🏤', name: { ru: 'ЖБИ-завод', en: 'Precast plant' } },
      { icon: '🌇', name: { ru: 'Домостроительный комбинат', en: 'Housing plant' } },
    ],
    items: [
      { icon: '⚪', name: { ru: 'Цемент', en: 'Cement' } },
      { icon: '🥣', name: { ru: 'Раствор', en: 'Mortar' } },
      { icon: '⬜', name: { ru: 'Бетонный блок', en: 'Concrete block' } },
      { icon: '🔳', name: { ru: 'Плита перекрытия', en: 'Floor slab' } },
      { icon: '⏹️', name: { ru: 'Фундамент', en: 'Foundation' } },
      { icon: '🌁', name: { ru: 'Эстакада', en: 'Overpass' } },
      { icon: '🏢', name: { ru: 'Офисный центр', en: 'Office center' } },
      { icon: '🏥', name: { ru: 'Больница', en: 'Hospital' } },
      { icon: '🏟️', name: { ru: 'Стадион', en: 'Stadium' } },
      { icon: '🌆', name: { ru: 'Микрорайон', en: 'Neighborhood' } },
    ],
  },
  roofing: {
    id: 'roofing',
    title: { ru: 'Кровля', en: 'Roofing' },
    color: '#f0c4b4',
    unlockLevel: 19,
    generators: [
      { icon: '🪜', name: { ru: 'Стремянка', en: 'Stepladder' } },
      { icon: '🔨', name: { ru: 'Кровельный молоток', en: 'Roofing hammer' } },
      { icon: '🧰', name: { ru: 'Набор кровельщика', en: 'Roofer kit' } },
      { icon: '🔥', name: { ru: 'Газовая горелка', en: 'Gas torch' } },
      { icon: '🏗️', name: { ru: 'Подъёмник', en: 'Lift' } },
      { icon: '🏭', name: { ru: 'Цех черепицы', en: 'Tile workshop' } },
      { icon: '🌆', name: { ru: 'Завод кровли', en: 'Roofing plant' } },
      { icon: '🏙️', name: { ru: 'Кровельный комбинат', en: 'Roofing works' } },
    ],
    items: [
      { icon: '🔺', name: { ru: 'Черепица', en: 'Roof tile' } },
      { icon: '📚', name: { ru: 'Пачка черепицы', en: 'Tile bundle' } },
      { icon: '🪟', name: { ru: 'Мансардное окно', en: 'Dormer window' } },
      { icon: '⛺', name: { ru: 'Навес', en: 'Canopy' } },
      { icon: '🏠', name: { ru: 'Крыша дома', en: 'House roof' } },
      { icon: '⛪', name: { ru: 'Крыша с колокольней', en: 'Bell tower roof' } },
      { icon: '🏯', name: { ru: 'Пагода', en: 'Pagoda roof' } },
      { icon: '🏰', name: { ru: 'Замковая кровля', en: 'Castle roof' } },
      { icon: '🕌', name: { ru: 'Купол', en: 'Dome' } },
      { icon: '🏛️', name: { ru: 'Кровля дворца', en: 'Palace roof' } },
    ],
  },
  tiles: {
    id: 'tiles',
    title: { ru: 'Плитка', en: 'Tiles' },
    color: '#f5dcc0',
    unlockLevel: 21,
    generators: [
      { icon: '🔧', name: { ru: 'Плиткорез', en: 'Tile cutter' } },
      { icon: '⚙️', name: { ru: 'Электроплиткорез', en: 'Power tile saw' } },
      { icon: '🛖', name: { ru: 'Гончарная мастерская', en: 'Pottery' } },
      { icon: '♨️', name: { ru: 'Печь обжига', en: 'Kiln' } },
      { icon: '🌡️', name: { ru: 'Муфельная печь', en: 'Muffle furnace' } },
      { icon: '🏭', name: { ru: 'Керамический цех', en: 'Ceramics shop' } },
      { icon: '🏢', name: { ru: 'Завод плитки', en: 'Tile factory' } },
      { icon: '🌇', name: { ru: 'Керамический комбинат', en: 'Ceramics works' } },
    ],
    items: [
      { icon: '🟤', name: { ru: 'Глина', en: 'Clay' } },
      { icon: '🟧', name: { ru: 'Плитка', en: 'Tile' } },
      { icon: '🀄', name: { ru: 'Изразец', en: 'Glazed tile' } },
      { icon: '🧩', name: { ru: 'Мозаика', en: 'Mosaic' } },
      { icon: '🛁', name: { ru: 'Ванная в плитке', en: 'Tiled bathroom' } },
      { icon: '🍽️', name: { ru: 'Кухонный фартук', en: 'Kitchen backsplash' } },
      { icon: '🏺', name: { ru: 'Ваза', en: 'Vase' } },
      { icon: '⛲', name: { ru: 'Мозаичный фонтан', en: 'Mosaic fountain' } },
      { icon: '🏊', name: { ru: 'Плиточный бассейн', en: 'Tiled pool' } },
      { icon: '🏛️', name: { ru: 'Мозаичный зал', en: 'Mosaic hall' } },
    ],
  },
  interior: {
    id: 'interior',
    title: { ru: 'Интерьер', en: 'Interior' },
    color: '#e2d4f2',
    unlockLevel: 23,
    generators: [
      { icon: '🧵', name: { ru: 'Катушка ниток', en: 'Thread spool' } },
      { icon: '🪡', name: { ru: 'Швейная игла', en: 'Sewing needle' } },
      { icon: '🧶', name: { ru: 'Клубок пряжи', en: 'Yarn ball' } },
      { icon: '🪢', name: { ru: 'Ткацкий станок', en: 'Loom' } },
      { icon: '🏭', name: { ru: 'Швейный цех', en: 'Sewing shop' } },
      { icon: '🏬', name: { ru: 'Мебельная фабрика', en: 'Furniture factory' } },
      { icon: '🏢', name: { ru: 'Дизайн-студия', en: 'Design studio' } },
      { icon: '🌆', name: { ru: 'Интерьерный холдинг', en: 'Interior group' } },
    ],
    items: [
      { icon: '🟪', name: { ru: 'Ткань', en: 'Fabric' } },
      { icon: '🧣', name: { ru: 'Плед', en: 'Blanket' } },
      { icon: '🛋️', name: { ru: 'Диван', en: 'Sofa' } },
      { icon: '🛏️', name: { ru: 'Кровать', en: 'Bed' } },
      { icon: '🕰️', name: { ru: 'Часы', en: 'Clock' } },
      { icon: '🧸', name: { ru: 'Детская', en: 'Nursery room' } },
      { icon: '🍽️', name: { ru: 'Столовая', en: 'Dining room' } },
      { icon: '🎹', name: { ru: 'Музыкальная гостиная', en: 'Music room' } },
      { icon: '🏨', name: { ru: 'Номер отеля', en: 'Hotel suite' } },
      { icon: '🏰', name: { ru: 'Интерьер дворца', en: 'Palace interior' } },
    ],
  },
  transport: {
    id: 'transport',
    title: { ru: 'Транспорт', en: 'Transport' },
    color: '#d6e4f0',
    unlockLevel: 25,
    generators: [
      { icon: '🔧', name: { ru: 'Гаечный ключ', en: 'Wrench' } },
      { icon: '🧰', name: { ru: 'Ящик инструментов', en: 'Toolbox' } },
      { icon: '🛞', name: { ru: 'Шиномонтаж', en: 'Tire shop' } },
      { icon: '⛽', name: { ru: 'Заправка', en: 'Gas station' } },
      { icon: '🏪', name: { ru: 'Автомастерская', en: 'Garage' } },
      { icon: '🏗️', name: { ru: 'Сборочный цех', en: 'Assembly shop' } },
      { icon: '🏭', name: { ru: 'Автозавод', en: 'Car plant' } },
      { icon: '🌐', name: { ru: 'Транспортная компания', en: 'Transport company' } },
    ],
    items: [
      { icon: '🛴', name: { ru: 'Самокат', en: 'Scooter' } },
      { icon: '🚲', name: { ru: 'Велосипед', en: 'Bicycle' } },
      { icon: '🛵', name: { ru: 'Мопед', en: 'Moped' } },
      { icon: '🚗', name: { ru: 'Автомобиль', en: 'Car' } },
      { icon: '🚙', name: { ru: 'Внедорожник', en: 'SUV' } },
      { icon: '🚐', name: { ru: 'Фургон', en: 'Van' } },
      { icon: '🚚', name: { ru: 'Грузовик', en: 'Truck' } },
      { icon: '🚌', name: { ru: 'Автобус', en: 'Bus' } },
      { icon: '🚂', name: { ru: 'Поезд', en: 'Train' } },
      { icon: '🚁', name: { ru: 'Вертолёт', en: 'Helicopter' } },
    ],
  },
  port: {
    id: 'port',
    title: { ru: 'Порт', en: 'Port' },
    color: '#c3e6e6',
    unlockLevel: 27,
    generators: [
      { icon: '🧭', name: { ru: 'Компас мастера', en: 'Compass' } },
      { icon: '🪝', name: { ru: 'Такелаж', en: 'Rigging' } },
      { icon: '🛖', name: { ru: 'Лодочный сарай', en: 'Boathouse' } },
      { icon: '🏚️', name: { ru: 'Мастерская', en: 'Workshop' } },
      { icon: '🏗️', name: { ru: 'Стапель', en: 'Slipway' } },
      { icon: '🏭', name: { ru: 'Судоверфь', en: 'Shipyard' } },
      { icon: '🌉', name: { ru: 'Сухой док', en: 'Dry dock' } },
      { icon: '🌐', name: { ru: 'Морская компания', en: 'Shipping company' } },
    ],
    items: [
      { icon: '🪢', name: { ru: 'Канат', en: 'Rope' } },
      { icon: '🛟', name: { ru: 'Спасательный круг', en: 'Life ring' } },
      { icon: '🛶', name: { ru: 'Лодка', en: 'Boat' } },
      { icon: '⛵', name: { ru: 'Парусник', en: 'Sailboat' } },
      { icon: '🚤', name: { ru: 'Катер', en: 'Speedboat' } },
      { icon: '🛥️', name: { ru: 'Яхта', en: 'Yacht' } },
      { icon: '⛴️', name: { ru: 'Паром', en: 'Ferry' } },
      { icon: '🚢', name: { ru: 'Лайнер', en: 'Liner' } },
      { icon: '⚓', name: { ru: 'Морской порт', en: 'Seaport' } },
      { icon: '🏝️', name: { ru: 'Курортный остров', en: 'Resort island' } },
    ],
  },
};

export const maxLevel = (chain: ChainId) => CHAINS[chain].items.length;
export const CHAIN_IDS = Object.keys(CHAINS) as ChainId[];

// ─── Сундук и ресурсы ───

export const CHEST_EVERY = 10; // каждые 10 отданных изделий
export const CHEST_MIN_ITEMS = 3;
export const CHEST_MAX_ITEMS = 8;
export const RES_MAX_LEVEL = 4; // забрать можно только на этом уровне

export interface ResDef {
  name: Text[]; // 4 уровня; иконки рисует components/ResIcon.tsx
  weight: number; // вероятность выпасть в сундуке
  rewards: number[]; // сколько даёт на каждом уровне (для деталей — не используется)
  unit: Text;
  anyLevel: boolean; // можно забрать на любом уровне
}

export const RESOURCES: Record<ResId, ResDef> = {
  coins: {
    weight: 35, rewards: [10, 20, 40, 80], anyLevel: true,
    unit: { ru: 'монет', en: 'coins' },
    name: [
      { ru: 'Монета', en: 'Coin' },
      { ru: 'Две монеты', en: 'Two coins' },
      { ru: 'Стопка монет', en: 'Coin stack' },
      { ru: 'Мешок монет', en: 'Coin sack' },
    ],
  },
  elixir: {
    weight: 30, rewards: [10, 30, 50, 100], anyLevel: true,
    unit: { ru: 'энергии', en: 'energy' },
    name: [
      { ru: 'Пробирка эликсира', en: 'Elixir vial' },
      { ru: 'Колба эликсира', en: 'Elixir flask' },
      { ru: 'Бутыль эликсира', en: 'Elixir bottle' },
      { ru: 'Бочонок эликсира', en: 'Elixir keg' },
    ],
  },
  gems: {
    weight: 15, rewards: [1, 3, 7, 15], anyLevel: true,
    unit: { ru: 'алмазов', en: 'diamonds' },
    name: [
      { ru: 'Алмаз', en: 'Diamond' },
      { ru: 'Два алмаза', en: 'Two diamonds' },
      { ru: 'Россыпь алмазов', en: 'Diamond cluster' },
      { ru: 'Шкатулка алмазов', en: 'Diamond casket' },
    ],
  },
  parts: {
    weight: 20, rewards: [0, 0, 0, 0], anyLevel: false,
    unit: { ru: '', en: '' },
    name: [
      { ru: 'Детали', en: 'Parts' },
      { ru: 'Узел', en: 'Assembly' },
      { ru: 'Механизм', en: 'Mechanism' },
      { ru: 'Готовый комплект', en: 'Complete kit' },
    ],
  },
};

export const CHEST_DEF: ItemDef = { icon: '🎁', name: { ru: 'Сундук', en: 'Chest' } };

// ─── Заказчики. ───

export const CUSTOMERS: { icon: string; name: Text }[] = [
  { icon: '👵', name: { ru: 'Агата', en: 'Agatha' } },
  { icon: '🧔', name: { ru: 'Тео', en: 'Theo' } },
  { icon: '👩‍🎨', name: { ru: 'Лина', en: 'Lina' } },
  { icon: '👨‍✈️', name: { ru: 'Капитан Рой', en: 'Captain Roy' } },
  { icon: '👧', name: { ru: 'Соня', en: 'Sonya' } },
  { icon: '🕵️', name: { ru: 'Незнакомец', en: 'Stranger' } },
  { icon: '👷', name: { ru: 'Марко', en: 'Marco' } },
];

// ─── Магазин. id совпадают с product id в App Store Connect / Google Play / RevenueCat. ───

export interface ShopProduct {
  id: string;
  title: Text;
  icon: string;
  gems: number;
  energy?: number;
  coins?: number;
  oneTime?: boolean;
  fallbackPrice: string; // показывается в веб-демо, на устройстве цену отдаёт стор
  badge?: Text;
}

export const SHOP_PRODUCTS: ShopProduct[] = [
  {
    id: 'starter_pack',
    title: { ru: 'Набор новичка', en: 'Starter pack' },
    icon: '🎀',
    gems: 100,
    energy: 100,
    coins: 500,
    oneTime: true,
    fallbackPrice: '$1.99',
    badge: { ru: 'x5 выгоднее', en: '5x value' },
  },
  { id: 'gems_80', title: { ru: 'Горсть алмазов', en: 'Handful of diamonds' }, icon: '💎', gems: 80, fallbackPrice: '$0.99' },
  {
    id: 'gems_500',
    title: { ru: 'Мешок алмазов', en: 'Bag of diamonds' },
    icon: '💰',
    gems: 500,
    fallbackPrice: '$4.99',
    badge: { ru: 'Популярно', en: 'Popular' },
  },
  { id: 'gems_1200', title: { ru: 'Сундук алмазов', en: 'Chest of diamonds' }, icon: '🧰', gems: 1200, fallbackPrice: '$9.99' },
];
