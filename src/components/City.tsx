import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { CUSTOMERS } from '../game/config';
import { areaProgress, areaUnlocked, heroUpgrades, isAreaDone, nextTaskIndex } from '../game/engine';
import type { GameState } from '../game/types';
import { AREAS, AREA_DONE_GEMS, UPGRADE_BONUS, taskCost, type CityTask } from '../content/city';
import { MAP_H, MAP_W, Tree, iso, pts } from '../city/iso';
import { Prop, propAnchor, variantNames, type PropSpec } from '../city/props';
import { FILLER, LAND, RIVER, ROADS, TREES } from '../city/world';
import { GrassPatches, SeaLife, Surf, Walkers, actors, decor } from '../city/life';
import { t, tr } from '../i18n';
import { Coin } from './Coin';
import { Icon, SvgIcon } from '../icons/Icon';
import { useClosable } from './Panels';

// Город: изометрическая карта бухты. Её можно двигать пальцем/мышью и приближать (щипок, колесо, кнопки).
// Кварталы героев: сломанные объекты стоят на карте, по нажатию снизу открывается список задач квартала.
// Задача строит объект: стройплощадка → объект «вырастает», поднимается пыль. Дизайн — из 3 нарисованных вариантов.

interface Props {
  s: GameState;
  area: number | null;
  setArea: (i: number | null) => void;
  onTask: (area: number, variant: number) => void;
  onDesign: (taskId: string, variant: number) => void;
  built: string | null; // id объекта, который только что построили (для анимации)
}

const K_MAX = 2.2;
const K_FLOOR = 0.28; // насколько можно отдалить карту
const DECOR = decor(); // мелкая детализация считается один раз

export function City({ s, area, setArea, onTask, onDesign, built }: Props) {
  const view = useRef<HTMLDivElement>(null);
  const [cam, setCam] = useState({ x: 0, y: 0, k: 0.5 });
  const [smooth, setSmooth] = useState(false);
  const [picker, setPicker] = useState<{ area: number; task: CityTask; mode: 'new' | 'change' } | null>(null);
  const size = useRef({ w: 390, h: 600 });

  const kMin = () => Math.max(K_FLOOR, Math.min(size.current.w / MAP_W, size.current.h / MAP_H));
  const clamp = useCallback((c: { x: number; y: number; k: number }) => {
    const k = Math.min(K_MAX, Math.max(kMin(), c.k));
    const { w, h } = size.current;
    // если карта меньше окна — центрируем, иначе не даём увести край карты внутрь окна
    const fit = (view: number, map: number, v: number) => (map <= view ? (view - map) / 2 : Math.min(0, Math.max(view - map, v)));
    return { k, x: fit(w, MAP_W * k, c.x), y: fit(h, MAP_H * k, c.y) };
  }, []);

  /** Плавно навести камеру на точку карты. */
  const focus = useCallback((px: number, py: number, k = 1.1) => {
    const { w, h } = size.current;
    setSmooth(true);
    setCam(clamp({ k, x: w / 2 - px * k, y: h * 0.38 - py * k }));
    window.setTimeout(() => setSmooth(false), 450);
  }, [clamp]);

  // Размер окна карты и стартовая камера — на первый квартал с доступной задачей.
  useLayoutEffect(() => {
    const el = view.current;
    if (!el) return;
    const measure = () => { size.current = { w: el.clientWidth, h: el.clientHeight }; };
    measure();
    const start = area ?? Math.max(0, AREAS.findIndex((_, i) => areaUnlocked(s, i) && nextTaskIndex(s, i) >= 0));
    const [lx, ly] = iso(...AREAS[start].label);
    const k0 = 1.2; // стартуем близко — видно людей и детали
    setCam(clamp({ k: k0, x: size.current.w / 2 - lx * k0, y: size.current.h * 0.45 - ly * k0 }));
    const ro = new ResizeObserver(() => { measure(); setCam((c) => clamp(c)); });
    ro.observe(el);
    return () => ro.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ─── Жесты: перетаскивание, щипок, колесо ───
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const gesture = useRef<{ moved: boolean; dist?: number; startK?: number; mid?: [number, number] }>({ moved: false });

  const onDown = (e: React.PointerEvent) => {
    if ((e.target as Element).closest('button')) return; // кнопки зума работают как обычно
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 1) gesture.current = { moved: false };
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      gesture.current = { moved: true, dist: Math.hypot(a.x - b.x, a.y - b.y), startK: cam.k };
    }
  };
  const onMove = (e: React.PointerEvent) => {
    const prev = pointers.current.get(e.pointerId);
    if (!prev) return;
    const cur = { x: e.clientX, y: e.clientY };
    pointers.current.set(e.pointerId, cur);
    if (pointers.current.size === 1) {
      const dx = cur.x - prev.x, dy = cur.y - prev.y;
      if (Math.abs(dx) + Math.abs(dy) > 0) {
        if (!gesture.current.moved && Math.hypot(dx, dy) < 3) return;
        gesture.current.moved = true;
        setCam((c) => clamp({ ...c, x: c.x + dx, y: c.y + dy }));
      }
    } else if (pointers.current.size === 2 && gesture.current.dist) {
      const [a, b] = [...pointers.current.values()];
      const rect = view.current!.getBoundingClientRect();
      const mx = (a.x + b.x) / 2 - rect.left, my = (a.y + b.y) / 2 - rect.top;
      const k = (gesture.current.startK ?? cam.k) * (Math.hypot(a.x - b.x, a.y - b.y) / gesture.current.dist);
      setCam((c) => zoomAt(c, k, mx, my));
    }
  };
  const onUp = (e: React.PointerEvent) => {
    const wasMoved = gesture.current.moved;
    pointers.current.delete(e.pointerId);
    if (wasMoved || pointers.current.size > 0) return;
    const hit = (document.elementFromPoint(e.clientX, e.clientY) as Element | null)?.closest('[data-area]') as HTMLElement | SVGElement | null;
    const i = hit ? Number(hit.getAttribute('data-area')) : NaN;
    if (Number.isNaN(i)) { setArea(null); return; }
    const taskId = hit?.getAttribute('data-task');
    const a = AREAS[i];
    const task = taskId ? a.tasks.find((x) => x.id === taskId) : null;
    // нажатие на уже построенный объект — сменить дизайн
    if (task && s.cityDone.includes(task.id) && task.prop.kind !== 'clear') {
      setArea(i);
      setPicker({ area: i, task, mode: 'change' });
      return;
    }
    setArea(i);
    const [lx, ly] = iso(...a.label);
    focus(lx, ly, Math.max(cam.k, 1));
  };
  const zoomAt = (c: { x: number; y: number; k: number }, k: number, mx: number, my: number) => {
    const nk = Math.min(K_MAX, Math.max(kMin(), k));
    const wx = (mx - c.x) / c.k, wy = (my - c.y) / c.k;
    return clamp({ k: nk, x: mx - wx * nk, y: my - wy * nk });
  };
  useEffect(() => {
    const el = view.current;
    if (!el) return;
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      const rect = el.getBoundingClientRect();
      setCam((c) => zoomAt(c, c.k * (e.deltaY < 0 ? 1.12 : 0.89), e.clientX - rect.left, e.clientY - rect.top));
    };
    el.addEventListener('wheel', wheel, { passive: false });
    return () => el.removeEventListener('wheel', wheel);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const zoomBtn = (f: number) => {
    setSmooth(true);
    setCam((c) => zoomAt(c, c.k * f, size.current.w / 2, size.current.h / 2));
    window.setTimeout(() => setSmooth(false), 300);
  };

  // ─── Что рисуем: все объекты, отсортированные по глубине ───
  const items = useMemo(() => {
    const list: { key: string; depth: number; node: ReactNode }[] = [];
    const beaconTask = AREAS.flatMap((a) => a.tasks).find((x) => x.prop.kind === 'beacon');
    FILLER.forEach((f, i) => list.push({ key: `f${i}`, depth: depthOf(f.spec), node: <Prop spec={f.spec} v={f.v} state="built" /> }));
    TREES.forEach(([x, y, k], i) => list.push({ key: `t${i}`, depth: x + y + 0.5, node: <Tree x={x} y={y} kind={k} /> }));
    list.push(...DECOR, ...actors(s));
    AREAS.forEach((a, ai) => {
      const open = areaUnlocked(s, ai);
      const next = nextTaskIndex(s, ai);
      a.tasks.forEach((task, ti) => {
        const done = s.cityDone.includes(task.id);
        const v = s.design[task.id] ?? 0;
        let node: ReactNode = <Prop spec={task.prop} v={v} state={done ? 'built' : 'broken'} />;
        if (task.prop.kind === 'lighthouse' && done && beaconTask && s.cityDone.includes(beaconTask.id)) {
          node = <LitLighthouse spec={task.prop} v={v} light={s.design[beaconTask.id] ?? 0} />;
        }
        if (task.prop.kind === 'beacon') node = null; // свет рисуется самим маяком
        list.push({
          key: task.id,
          depth: depthOf(task.prop),
          node: (
            <g data-area={ai} data-task={task.id} className={built === task.id ? 'rise' : ''}>
              {node}
              {open && ti === next && <NextMark spec={task.prop} />}
            </g>
          ),
        });
      });
    });
    return list.sort((a, b) => a.depth - b.depth);
  }, [s, built]);

  const sel = area !== null ? AREAS[area] : null;

  return (
    <section className="city iso-city">
      <div
        ref={view}
        className="map-view"
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={(e) => pointers.current.delete(e.pointerId)}
      >
        <div className={`map-layer ${smooth ? 'smooth' : ''}`} style={{ transform: `translate(${cam.x}px, ${cam.y}px) scale(${cam.k})` }}>
          <svg width={MAP_W} height={MAP_H} viewBox={`0 0 ${MAP_W} ${MAP_H}`} className="iso-map">
            <Ground />
            <SeaLife />
            {items.map((it) => <g key={it.key}>{it.node}</g>)}
            <Walkers />
            {AREAS.map((a, i) => <Fog key={a.id} i={i} open={areaUnlocked(s, i)} />)}
            {AREAS.map((a, i) => <AreaSign key={a.id} s={s} i={i} selected={area === i} />)}
            {built && <Dust id={built} />}
          </svg>
        </div>
        <div className="map-zoom">
          <button onClick={() => zoomBtn(1.25)} aria-label="zoom in">+</button>
          <button onClick={() => zoomBtn(0.8)} aria-label="zoom out">−</button>
        </div>
        {!sel && <div className="map-hint">{t('mapHint')}</div>}
      </div>

      {sel && area !== null && (
        <AreaPanel
          s={s}
          area={area}
          onClose={() => setArea(null)}
          onNav={(d) => {
            const n = (area + d + AREAS.length) % AREAS.length;
            setArea(n);
            const [lx, ly] = iso(...AREAS[n].label);
            focus(lx, ly, Math.max(cam.k, 1));
          }}
          onStart={(ti) => {
            const task = sel.tasks[ti];
            const [ax, ay] = propAnchor(task.prop);
            focus(ax, ay + 40, Math.max(cam.k, 1.1));
            if (task.prop.kind === 'clear') onTask(area, 0);
            else setPicker({ area, task, mode: 'new' });
          }}
        />
      )}

      {picker && (
        <DesignPicker
          task={picker.task}
          current={picker.mode === 'change' ? s.design[picker.task.id] ?? 0 : -1}
          cost={picker.mode === 'new' ? taskCost(picker.area, AREAS[picker.area].tasks.indexOf(picker.task)) : null}
          onPick={(v) => {
            if (picker.mode === 'new') onTask(picker.area, v);
            else onDesign(picker.task.id, v);
            setPicker(null);
          }}
          onClose={() => setPicker(null)}
        />
      )}
    </section>
  );
}

/** Значок «!» над объектом, который строится следующим. */
function NextMark({ spec }: { spec: PropSpec }) {
  const [x, y] = propAnchor(spec);
  return (
    <g className="next-mark" transform={`translate(${x} ${y - 18})`}>
      <path d="M0 14 L-7 2 A14 14 0 1 1 7 2 Z" fill="#f2b134" stroke="#fff" strokeWidth="2.5" />
      <text x="0" y="-1" textAnchor="middle" fontSize="16" fontWeight="900" fill="#fff">!</text>
    </g>
  );
}

/** Глубина для сортировки «от дальнего к ближнему». Плоские объекты — снизу. */
function depthOf(p: PropSpec): number {
  const flat = p.kind === 'plaza' || p.kind === 'court' || p.kind === 'clear' || p.kind === 'pier' || p.kind === 'bridge';
  return (flat ? -100 : 0) + p.x + (p.w ?? 1) + p.y + (p.d ?? 1);
}

function LitLighthouse({ spec, v, light }: { spec: PropSpec; v: number; light: number }) {
  // маяк в выбранном стиле + выбранный цвет света
  return <Prop spec={{ ...spec, lit: light }} v={v} state="built" />;
}

// ─── Земля: море, пляж, трава, река, дороги ───

function Ground() {
  const land = pts(LAND.map(([x, y]) => iso(x, y)));
  const river = RIVER.map(([x, y], i) => `${i ? 'L' : 'M'}${iso(x, y).join(' ')}`).join(' ');
  return (
    <g>
      <defs>
        <pattern id="sea" width="120" height="60" patternUnits="userSpaceOnUse">
          <rect width="120" height="60" fill="#5fb3cf" />
          <path d="M10 20 q10 -6 20 0 M70 45 q10 -6 20 0 M60 12 q8 -5 16 0" stroke="#ffffff" strokeOpacity="0.35" strokeWidth="2" fill="none" strokeLinecap="round" />
        </pattern>
        <pattern id="grass" width="64" height="32" patternUnits="userSpaceOnUse">
          <rect width="64" height="32" fill="#a9cf86" />
          <path d="M8 10 l2 -4 l2 4 M40 24 l2 -4 l2 4 M52 8 l2 -3 l2 3" stroke="#93bf70" strokeWidth="1.2" fill="none" />
        </pattern>
        <pattern id="net" width="6" height="6" patternUnits="userSpaceOnUse">
          <path d="M0 0 L6 6 M6 0 L0 6" stroke="#6b5a48" strokeWidth="0.6" />
        </pattern>
      </defs>
      <rect width={MAP_W} height={MAP_H} fill="url(#sea)" />
      <polygon points={land} fill="#7fc3d8" stroke="#7fc3d8" strokeWidth="70" strokeLinejoin="round" />
      <Surf />
      <polygon points={land} fill="#ecd9a6" stroke="#ecd9a6" strokeWidth="40" strokeLinejoin="round" />
      <polygon points={land} fill="url(#grass)" stroke="#a9cf86" strokeWidth="4" strokeLinejoin="round" />
      <clipPath id="landclip"><polygon points={land} /></clipPath>
      <GrassPatches />
      <g clipPath="url(#landclip)">
        <path d={river} fill="none" stroke="#d8c48f" strokeWidth="88" strokeLinecap="round" strokeLinejoin="round" />
        <path d={river} fill="none" stroke="#5fb3cf" strokeWidth="70" strokeLinecap="round" strokeLinejoin="round" />
        <path d={river} fill="none" stroke="#ffffff" strokeOpacity="0.25" strokeWidth="3" strokeDasharray="14 22" className="flow" />
      </g>
      {ROADS.map((r, i) => {
        const d = r.map(([x, y], k) => `${k ? 'L' : 'M'}${iso(x, y).join(' ')}`).join(' ');
        return (
          <g key={i}>
            <path d={d} fill="none" stroke="#c9b28a" strokeWidth="38" strokeLinecap="round" strokeLinejoin="round" />
            <path d={d} fill="none" stroke="#e8dcc2" strokeWidth="32" strokeLinecap="round" strokeLinejoin="round" />
            <path d={d} fill="none" stroke="#d4c3a2" strokeWidth="1.5" strokeDasharray="10 12" />
          </g>
        );
      })}
    </g>
  );
}

/** Туман над закрытым кварталом. */
function Fog({ i, open }: { i: number; open: boolean }) {
  if (open) return null;
  const a = AREAS[i];
  const [cx, cy] = iso(...a.label);
  return (
    <g data-area={i} className="fog">
      {[[-80, 30, 150], [70, 50, 140], [0, 110, 170], [-120, 140, 120], [130, 150, 120]].map(([dx, dy, r], k) => (
        <ellipse key={k} cx={cx + dx} cy={cy + dy} rx={r} ry={r * 0.55} fill="#f4f1ea" opacity="0.86" />
      ))}
    </g>
  );
}

/** Табличка квартала: портрет героя, название, прогресс; «!» если задача по карману. */
function AreaSign({ s, i, selected }: { s: GameState; i: number; selected: boolean }) {
  const a = AREAS[i];
  const [x, y] = iso(...a.label);
  const open = areaUnlocked(s, i);
  const prog = areaProgress(s, i);
  const ti = nextTaskIndex(s, i);
  const cost = open && ti >= 0 ? taskCost(i, ti) : null;
  const ready = !!cost && (cost.currency === 'stars' ? s.stars >= cost.amount : s.coins >= cost.amount);
  const name = tr(a.name);
  const w = Math.max(150, name.length * 9.5 + 70);
  return (
    <g data-area={i} className={`sign ${selected ? 'sel' : ''}`} transform={`translate(${x} ${y - 70})`}>
      <line x1="0" y1="20" x2="0" y2="70" stroke="#6b4a2c" strokeWidth="4" />
      <rect x={-w / 2} y={-22} width={w} height={44} rx={22} fill={open ? '#fffaf0' : '#e9e4da'} stroke={selected ? '#d2691e' : 'rgba(0,0,0,0.25)'} strokeWidth={selected ? 3 : 1.5} />
      <circle cx={-w / 2 + 22} cy={0} r={17} fill="#d8efec" />
      <SvgIcon e={CUSTOMERS[a.hero].icon} x={-w / 2 + 9} y={-13} size={26} />
      <text x={-w / 2 + 46} y={-3} fontSize="14" fontWeight="800" fill="#3b2418">{name}</text>
      {open ? (
        <g>
          <rect x={-w / 2 + 46} y={6} width={w - 70} height={6} rx={3} fill="#eadcc7" />
          <rect x={-w / 2 + 46} y={6} width={((w - 70) * prog) / a.tasks.length} height={6} rx={3} fill={isAreaDone(s, i) ? '#3f9b5a' : '#f2b134'} />
        </g>
      ) : (
        <text x={-w / 2 + 46} y={14} fontSize="11" fill="#8a7466">🔒 {t('level')} {a.unlockLevel}</text>
      )}
      {ready && (
        <g className="pulse">
          <circle cx={w / 2 - 4} cy={-18} r={12} fill="#e2574c" stroke="#fff" strokeWidth="2" />
          <text x={w / 2 - 4} y={-13} textAnchor="middle" fontSize="14" fontWeight="900" fill="#fff">!</text>
        </g>
      )}
    </g>
  );
}

/** Пыль и искры на месте стройки. */
function Dust({ id }: { id: string }) {
  const task = AREAS.flatMap((a) => a.tasks).find((x) => x.id === id);
  if (!task) return null;
  const [x, y] = iso(task.prop.x + (task.prop.w ?? 1) / 2, task.prop.y + (task.prop.d ?? 1) / 2);
  return (
    <g className="dust" key={id}>
      {Array.from({ length: 10 }, (_, k) => {
        const a = (k / 10) * Math.PI * 2;
        return <circle key={k} cx={x} cy={y} r={10} fill="#e9dcc4" style={{ ['--dx' as string]: `${Math.cos(a) * 60}px`, ['--dy' as string]: `${Math.sin(a) * 28}px` }} />;
      })}
      {Array.from({ length: 6 }, (_, k) => (
        <text key={`s${k}`} x={x + (k - 3) * 22} y={y - 60 - (k % 2) * 30} fontSize="20" className="spark" style={{ animationDelay: `${k * 0.08}s` }}>✨</text>
      ))}
    </g>
  );
}

// ─── Нижняя панель квартала (как «блокнот задач» в Gossip Harbor) ───

function AreaPanel({ s, area, onClose, onNav, onStart }: { s: GameState; area: number; onClose: () => void; onNav: (d: number) => void; onStart: (ti: number) => void }) {
  const a = AREAS[area];
  const hero = CUSTOMERS[a.hero];
  const open = areaUnlocked(s, area);
  const next = nextTaskIndex(s, area);
  const bonus = Math.round(heroUpgrades(s, a.hero) * UPGRADE_BONUS * 100);
  const progress = areaProgress(s, area);
  return (
    <div className="area-panel">
      <div className="area-head">
        <button className="nav-arrow" onClick={() => onNav(-1)} aria-label="prev">‹</button>
        <span className="avatar"><Icon e={hero.icon} /></span>
        <div className="grow">
          <b>{tr(a.name)}</b>
          <small className="muted">{progress}/{a.tasks.length} · {bonus > 0 ? `${tr(hero.name)} +${bonus}% ${t('toOrders')}` : `${tr(hero.name)}`}</small>
        </div>
        <button className="nav-arrow" onClick={() => onNav(1)} aria-label="next">›</button>
        <button className="x" onClick={onClose} aria-label={t('close')}>
          <svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" /></svg>
        </button>
      </div>
      {!open ? (
        <p className="muted small center">🔒 {t('opensAt')} {a.unlockLevel}</p>
      ) : isAreaDone(s, area) ? (
        <p className="ok center small">✔ {t('areaDone')} +{AREA_DONE_GEMS} 💎 · {t('changeDesignHint')}</p>
      ) : (
        <ul className="gh-tasks">
          {a.tasks.map((task, ti) => ({ task, ti })).filter(({ ti }) => ti >= next && ti <= next + 1).map(({ task, ti }) => {
            const cost = taskCost(area, ti);
            const can = cost.currency === 'stars' ? s.stars >= cost.amount : s.coins >= cost.amount;
            return (
              <li key={task.id} className={ti === next ? 'current' : 'later'}>
                <span className="grow">
                  {tr(task.title)}
                  <small>{task.kind === 'story' ? t('storyTask') : `${t('heroTask')} · +10% ${t('toOrders')}`}</small>
                </span>
                {ti === next ? (
                  <button className={`btn ${can ? '' : 'off'}`} onClick={() => onStart(ti)}>
                    {cost.currency === 'stars' ? '⭐' : <Coin />} {cost.amount}
                  </button>
                ) : (
                  <span className="muted small">🔒</span>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

/** Выбор дизайна: три нарисованных превью объекта. */
function DesignPicker({
  task, current, cost, onPick, onClose,
}: { task: CityTask; current: number; cost: { currency: 'stars' | 'coins'; amount: number } | null; onPick: (v: number) => void; onClose: () => void }) {
  const [closing, close] = useClosable(onClose);
  const names = variantNames(task.prop.kind);
  const spec = task.prop;
  const [ax, ay] = iso(spec.x + (spec.w ?? 1) / 2, spec.y + (spec.d ?? 1) / 2);
  const [, topY] = propAnchor(spec);
  const span = Math.max(100, ((spec.w ?? 1) + (spec.d ?? 1)) * 40 + 50);
  const height = Math.max(100, ay - topY + 70);
  const vb = `${ax - span / 2} ${ay - height + 40} ${span} ${height}`;
  return (
    <div className={`backdrop center-modal ${closing ? 'closing' : ''}`} onClick={close}>
      <div className="picker" onClick={(e) => e.stopPropagation()}>
        <b>{tr(task.title)}</b>
        <small className="muted">{t('chooseDesign')}</small>
        <div className="picker-opts">
          {[0, 1, 2].map((v) => (
            <button key={v} className={v === current ? 'on' : ''} onClick={() => onPick(v)}>
              <svg viewBox={vb} className="picker-svg">
                <defs>
                  <pattern id={`pg${v}`} width="64" height="32" patternUnits="userSpaceOnUse"><rect width="64" height="32" fill="#a9cf86" /></pattern>
                  <pattern id="net" width="6" height="6" patternUnits="userSpaceOnUse"><path d="M0 0 L6 6 M6 0 L0 6" stroke="#6b5a48" strokeWidth="0.6" /></pattern>
                </defs>
                <rect x={ax - span} y={ay - height} width={span * 2} height={height * 2} fill={spec.kind === 'boat' || spec.kind === 'buoy' ? '#5fb3cf' : '#a9cf86'} />
                <Prop spec={spec} v={v} state="built" />
              </svg>
              <small>{tr(names[v])}</small>
            </button>
          ))}
        </div>
        {cost && (
          <small className="muted">
            {t('price')}: {cost.currency === 'stars' ? '⭐' : <Coin />} {cost.amount}
          </small>
        )}
      </div>
    </div>
  );
}
