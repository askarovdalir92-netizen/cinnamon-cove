// Лёгкие анимации поверх интерфейса на Web Animations API (без библиотек).
// Всё рисуется в отдельном слое над приложением и удаляется по окончании.

const reduce = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

function layer(): HTMLElement {
  let el = document.getElementById('fx-layer');
  if (!el) {
    el = document.createElement('div');
    el.id = 'fx-layer';
    document.body.appendChild(el);
  }
  return el;
}

const center = (r: DOMRect) => ({ x: r.left + r.width / 2, y: r.top + r.height / 2 });

export const cellEl = (idx: number) => document.querySelector<HTMLElement>(`[data-idx="${idx}"]`);
export const pieceEl = (idx: number) => cellEl(idx)?.querySelector<HTMLElement>('.piece') ?? null;
export const hudEl = (name: 'coins' | 'gems' | 'energy' | 'stars' | 'xp') => document.querySelector<HTMLElement>(`[data-fx="${name}"]`);
export const orderEl = (id: number) => document.querySelector<HTMLElement>(`[data-order="${id}"]`);

/** Копия элемента, закреплённая в слое эффектов поверх исходного места. */
function ghostOf(src: HTMLElement, rect = src.getBoundingClientRect()): HTMLElement {
  const g = src.cloneNode(true) as HTMLElement;
  g.classList.add('fx-ghost');
  g.classList.remove('pop', 'land', 'merge-flash');
  Object.assign(g.style, {
    position: 'fixed', left: `${rect.left}px`, top: `${rect.top}px`, width: `${rect.width}px`, height: `${rect.height}px`,
    margin: '0', pointerEvents: 'none', opacity: '1', zIndex: '80', containerType: 'inline-size',
  });
  layer().appendChild(g);
  return g;
}

/**
 * Перелёт по дуге из точки A в B. Возвращает промис окончания.
 * scaleTo — масштаб в конце (например, 0.4, когда монета влетает в счётчик).
 */
export function flyBetween(src: HTMLElement, fromRect: DOMRect, toRect: DOMRect, opts: { duration?: number; delay?: number; scaleTo?: number; arc?: number } = {}) {
  const { duration = 420, delay = 0, scaleTo = 1, arc = -60 } = opts;
  if (reduce()) return Promise.resolve();
  const g = ghostOf(src, fromRect);
  const a = center(fromRect), b = center(toRect);
  const dx = b.x - a.x, dy = b.y - a.y;
  const k = (toRect.width / fromRect.width) * scaleTo;
  const anim = g.animate(
    [
      { transform: 'translate(0,0) scale(1)', opacity: 1 },
      { transform: `translate(${dx * 0.5}px, ${dy * 0.5 + arc}px) scale(${1.15})`, opacity: 1, offset: 0.5 },
      { transform: `translate(${dx}px, ${dy}px) scale(${k})`, opacity: scaleTo < 1 ? 0.2 : 1 },
    ],
    { duration, delay, easing: 'cubic-bezier(.45,.05,.35,1)', fill: 'both' },
  );
  return anim.finished.then(() => g.remove()).catch(() => g.remove());
}

/** Предмет «прилетает» в клетку из другой клетки (вылет из инструмента или сундука). */
export function arriveInCell(fromIdx: number, toIdx: number, delay = 0) {
  const from = cellEl(fromIdx), to = cellEl(toIdx);
  const piece = pieceEl(toIdx);
  if (!from || !to || !piece) return;
  piece.style.opacity = '0';
  flyBetween(piece, from.getBoundingClientRect(), to.getBoundingClientRect(), { duration: 380, delay, arc: -40 }).then(() => {
    piece.style.opacity = '';
    pop(piece);
  });
}

/** Фишка улетает из клетки в цель (счётчик, заказ) и уменьшается. Вызывать ДО того, как фишка исчезнет из состояния. */
export function leaveCell(idx: number, target: HTMLElement | null, delay = 0) {
  const piece = pieceEl(idx);
  if (!piece || !target) return;
  flyBetween(piece, piece.getBoundingClientRect(), target.getBoundingClientRect(), { duration: 560, delay, scaleTo: 0.5, arc: -80 }).then(() => bump(target));
}

/** Несколько иконок (например, монет) летят из одной точки в счётчик. */
export function shower(from: HTMLElement | DOMRect, target: HTMLElement | null, html: string, count = 5) {
  if (!target || reduce()) return;
  const fr = from instanceof HTMLElement ? from.getBoundingClientRect() : from;
  const to = target.getBoundingClientRect();
  for (let i = 0; i < count; i++) {
    const el = document.createElement('div');
    el.className = 'fx-coin';
    el.innerHTML = html;
    const s = 26;
    Object.assign(el.style, { position: 'fixed', left: `${center(fr).x - s / 2}px`, top: `${center(fr).y - s / 2}px`, width: `${s}px`, height: `${s}px`, zIndex: '90', pointerEvents: 'none' });
    layer().appendChild(el);
    const sx = (Math.random() - 0.5) * 70, sy = (Math.random() - 0.5) * 40 - 30;
    const dx = center(to).x - center(fr).x, dy = center(to).y - center(fr).y;
    el.animate(
      [
        { transform: 'translate(0,0) scale(0.4)', opacity: 0 },
        { transform: `translate(${sx}px, ${sy}px) scale(1.1)`, opacity: 1, offset: 0.3 },
        { transform: `translate(${dx}px, ${dy}px) scale(0.6)`, opacity: 0.9 },
      ],
      { duration: 700, delay: i * 55, easing: 'cubic-bezier(.5,0,.3,1)', fill: 'both' },
    ).finished.then(() => { el.remove(); if (i === count - 1) bump(target); }).catch(() => el.remove());
  }
}

/** Вспышка: кольцо + искры. Для слияния, сундука, стройки. */
export function burst(at: HTMLElement | DOMRect, opts: { color?: string; sparks?: number; ring?: boolean } = {}) {
  if (reduce()) return;
  const { color = '#ffd24a', sparks = 10, ring = true } = opts;
  const r = at instanceof HTMLElement ? at.getBoundingClientRect() : at;
  const c = center(r);
  if (ring) {
    const ringEl = document.createElement('div');
    ringEl.className = 'fx-ring';
    const s = Math.max(r.width, 40);
    Object.assign(ringEl.style, { left: `${c.x - s / 2}px`, top: `${c.y - s / 2}px`, width: `${s}px`, height: `${s}px`, borderColor: color });
    layer().appendChild(ringEl);
    ringEl.animate([{ transform: 'scale(0.4)', opacity: 0.9 }, { transform: 'scale(1.7)', opacity: 0 }], { duration: 480, easing: 'ease-out' })
      .finished.then(() => ringEl.remove()).catch(() => ringEl.remove());
  }
  for (let i = 0; i < sparks; i++) {
    const p = document.createElement('div');
    p.className = 'fx-spark';
    const size = 5 + Math.random() * 6;
    Object.assign(p.style, { left: `${c.x - size / 2}px`, top: `${c.y - size / 2}px`, width: `${size}px`, height: `${size}px`, background: i % 3 ? color : '#ffffff' });
    layer().appendChild(p);
    const a = (i / sparks) * Math.PI * 2 + Math.random() * 0.4;
    const dist = 26 + Math.random() * 30;
    p.animate(
      [{ transform: 'translate(0,0) scale(1)', opacity: 1 }, { transform: `translate(${Math.cos(a) * dist}px, ${Math.sin(a) * dist}px) scale(0.2)`, opacity: 0 }],
      { duration: 520 + Math.random() * 200, easing: 'cubic-bezier(.2,.8,.3,1)' },
    ).finished.then(() => p.remove()).catch(() => p.remove());
  }
}

/** Всплывающий текст «+20» над точкой. */
export function floatText(at: HTMLElement | DOMRect, text: string, color = '#ffffff') {
  if (reduce()) return;
  const r = at instanceof HTMLElement ? at.getBoundingClientRect() : at;
  const el = document.createElement('div');
  el.className = 'fx-text';
  el.textContent = text;
  el.style.color = color;
  Object.assign(el.style, { left: `${center(r).x}px`, top: `${r.top}px` });
  layer().appendChild(el);
  el.animate([{ transform: 'translate(-50%, 0) scale(0.7)', opacity: 0 }, { transform: 'translate(-50%, -14px) scale(1.1)', opacity: 1, offset: 0.25 }, { transform: 'translate(-50%, -46px) scale(1)', opacity: 0 }], { duration: 1000, easing: 'ease-out' })
    .finished.then(() => el.remove()).catch(() => el.remove());
}

/** «Подпрыгивание» элемента (счётчик, карточка). */
export function bump(el: HTMLElement | null) {
  if (!el || reduce()) return;
  el.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.18)' }, { transform: 'scale(0.96)' }, { transform: 'scale(1)' }], { duration: 380, easing: 'ease-out' });
}

/** Появление с отскоком. */
export function pop(el: HTMLElement | null) {
  if (!el || reduce()) return;
  el.animate([{ transform: 'scale(0.5)' }, { transform: 'scale(1.15)' }, { transform: 'scale(1)' }], { duration: 320, easing: 'cubic-bezier(.2,1.6,.4,1)' });
}

/** Лёгкое покачивание (ошибка: нет энергии, нет места). */
export function shake(el: HTMLElement | null) {
  if (!el || reduce()) return;
  el.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-6px)' }, { transform: 'translateX(6px)' }, { transform: 'translateX(-3px)' }, { transform: 'translateX(0)' }], { duration: 320 });
}
