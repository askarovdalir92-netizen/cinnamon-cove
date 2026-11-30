import { useRef, useState } from 'react';
import { CHAINS, CHEST_DEF, COLS, RESOURCES, RES_MAX_LEVEL } from '../game/config';
import { canMerge } from '../game/engine';
import type { Cell, ChainId, Piece } from '../game/types';
import { PartsIcon, ResIcon } from './ResIcon';

interface Props {
  board: Cell[];
  selected: number | null;
  wanted: Set<string>; // "chain:level" предметов, нужных в заказах
  pulse: { idx: number; key: number } | null;
  onTap: (idx: number) => void;
  onDrop: (from: number, to: number) => void;
}

export const defOf = (p: Piece) => {
  if (p.kind === 'chest') return CHEST_DEF;
  if (p.kind === 'res') return { icon: '', name: RESOURCES[p.res].name[p.level - 1] };
  return (p.kind === 'gen' ? CHAINS[p.chain].generators : CHAINS[p.chain].items)[p.level - 1];
};
export const iconOf = (p: Piece) => defOf(p).icon;

/** Картинка фишки: эмодзи для изделий/инструментов, SVG для ресурсов. */
export function PieceIcon({ p }: { p: Piece }) {
  if (p.kind === 'res') {
    return p.res === 'parts'
      ? <PartsIcon chain={p.chain ?? 'wood'} level={p.level} />
      : <ResIcon res={p.res} level={p.level} />;
  }
  if (p.kind === 'gen') {
    const def = CHAINS[p.chain].generators[p.level - 1];
    return (
      <>
        <span className="emoji">{def.icon}</span>
        <span className="gen-badge">{genBadge(p.chain, p.level)}</span>
      </>
    );
  }
  return <span className="emoji">{iconOf(p)}</span>;
}

/** Значок в углу инструмента: что он производит (или уточнение, например ⛽ у бензопилы). */
export const genBadge = (chain: ChainId, level: number) =>
  CHAINS[chain].generators[level - 1].badge ?? CHAINS[chain].items[0].icon;

interface Drag {
  from: number;
  x: number;
  y: number;
  sx: number;
  sy: number;
  moved: boolean;
}

export function Board({ board, selected, wanted, pulse, onTap, onDrop }: Props) {
  const [drag, setDrag] = useState<Drag | null>(null);
  const dragRef = useRef<Drag | null>(null);

  const set = (d: Drag | null) => {
    dragRef.current = d;
    setDrag(d);
  };

  const cellAt = (x: number, y: number): number | null => {
    const el = document.elementFromPoint(x, y)?.closest('[data-idx]') as HTMLElement | null;
    return el ? Number(el.dataset.idx) : null;
  };

  const onPointerDown = (e: React.PointerEvent) => {
    const idx = cellAt(e.clientX, e.clientY);
    if (idx === null || !board[idx]) return;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    set({ from: idx, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, moved: false });
  };

  const onPointerMove = (e: React.PointerEvent) => {
    const d = dragRef.current;
    if (!d) return;
    const moved = d.moved || Math.hypot(e.clientX - d.sx, e.clientY - d.sy) > 8;
    set({ ...d, x: e.clientX, y: e.clientY, moved });
  };

  const onPointerUp = (e: React.PointerEvent) => {
    const d = dragRef.current;
    set(null);
    if (!d) return;
    if (!d.moved) return onTap(d.from);
    const to = cellAt(e.clientX, e.clientY);
    if (to !== null) onDrop(d.from, to);
  };

  const dragging = drag?.moved ? board[drag.from] : null;

  return (
    <div
      className="board"
      style={{ gridTemplateColumns: `repeat(${COLS}, 1fr)` }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={() => set(null)}
    >
      {board.map((cell, i) => {
        const isSrc = drag?.moved && drag.from === i;
        const mergeTarget = dragging && i !== drag!.from && canMerge(dragging, cell);
        const want = cell?.kind === 'item' && wanted.has(`${cell.chain}:${cell.level}`);
        const tint = cell && (cell.kind === 'item' || cell.kind === 'gen') ? CHAINS[cell.chain].color : undefined;
        const ready = cell?.kind === 'res' && cell.level >= RES_MAX_LEVEL;
        const cls = [
          'cell',
          (Math.floor(i / COLS) + (i % COLS)) % 2 ? 'alt' : '',
          selected === i ? 'selected' : '',
          mergeTarget ? 'merge-target' : '',
        ].join(' ');
        return (
          <div key={i} data-idx={i} className={cls}>
            {cell && (
              <div
                key={pulse?.idx === i ? pulse.key : undefined}
                className={`piece ${cell.kind} ${ready ? 'ready' : ''} ${pulse?.idx === i ? 'pop' : ''}`}
                style={{ opacity: isSrc ? 0.25 : 1, ['--tint' as string]: tint }}
              >
                <PieceIcon p={cell} />
                {(cell.kind === 'item' || cell.kind === 'gen') && <span className="lvl">{cell.level}</span>}
                {cell.kind === 'res' && <span className="lvl">{cell.level}/{RES_MAX_LEVEL}</span>}
                {cell.kind === 'chest' && <span className="lvl">×{cell.items.length}</span>}
                {want && <span className="want">✓</span>}
              </div>
            )}
          </div>
        );
      })}
      {dragging && drag && (
        <div className="ghost" style={{ left: drag.x, top: drag.y }}>
          <PieceIcon p={dragging} />
        </div>
      )}
    </div>
  );
}
