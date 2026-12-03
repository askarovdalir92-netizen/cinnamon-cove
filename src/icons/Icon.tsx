import { memo } from 'react';
import { FLUENT } from './fluent';

// Иконка из набора Microsoft Fluent Emoji по символу эмодзи: <Icon e="🪵" />.
// Если иконки нет в наборе — показывается обычный эмодзи.

const key = (e: string) => e.replace(/️/g, '');

export const hasIcon = (e: string) => key(e) in FLUENT;

export const Icon = memo(function Icon({ e, size, className = '' }: { e: string; size?: number | string; className?: string }) {
  const body = FLUENT[key(e)];
  const style = size !== undefined ? { width: size, height: size } : undefined;
  if (!body) return <span className={`ico ico-text ${className}`} style={style}>{e}</span>;
  return (
    <svg className={`ico ${className}`} style={style} viewBox="0 0 32 32" aria-hidden="true" dangerouslySetInnerHTML={{ __html: body }} />
  );
});

/** Для SVG-карты города: та же иконка вложенным <svg> по координатам. */
export function SvgIcon({ e, x, y, size }: { e: string; x: number; y: number; size: number }) {
  const body = FLUENT[key(e)];
  if (!body) return <text x={x + size / 2} y={y + size * 0.85} textAnchor="middle" fontSize={size}>{e}</text>;
  return <svg x={x} y={y} width={size} height={size} viewBox="0 0 32 32" dangerouslySetInnerHTML={{ __html: body }} />;
}

/** Строка с эмодзи → текст, где каждый эмодзи заменён иконкой (для тостов и подписей). */
const EMOJI_RE = /(\p{Extended_Pictographic}(?:️)?(?:‍\p{Extended_Pictographic}(?:️)?)*)/u;
export function RichText({ text }: { text: string }) {
  const parts = text.split(EMOJI_RE);
  return (
    <>
      {parts.map((p, i) => (i % 2 === 1 && hasIcon(p) ? <Icon key={i} e={p} className="inline" /> : p))}
    </>
  );
}

/** SVG-строка иконки — для эффектов, которые рисуются вне React (полёт монет). */
export function iconHTML(e: string): string {
  const body = FLUENT[key(e)];
  return body ? `<svg viewBox="0 0 32 32" width="100%" height="100%">${body}</svg>` : `<span style="font-size:22px">${e}</span>`;
}
