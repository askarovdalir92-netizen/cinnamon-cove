import { CHAINS, RESOURCES, RES_MAX_LEVEL, genSpawn } from '../game/config';
import type { Piece } from '../game/types';
import { t, tr } from '../i18n';
import { PieceIcon, genBadge } from './Board';
import { Coin } from './Coin';
import { Sheet } from './Panels';

/**
 * Подробная информация о выбранной фишке — открывается из инфо-панели под полем.
 * Для изделия и инструмента: вся цепочка (инструменты 1–8 и изделия 1–10), текущий уровень подсвечен.
 * Для ресурса: что даёт каждый уровень. Для сундука: что внутри.
 */
export function PieceInfo({ piece, onClose }: { piece: Piece; onClose: () => void }) {
  if (piece.kind === 'chest') {
    return (
      <Sheet title={t('chestTitle')} onClose={onClose}>
        <p className="muted small">{t('chestTap')}</p>
        <div className="chest-items">
          {piece.items.map((p, i) => (
            <span key={i} className="mini-piece"><PieceIcon p={p} /></span>
          ))}
        </div>
      </Sheet>
    );
  }

  if (piece.kind === 'res') {
    const r = RESOURCES[piece.res];
    const isParts = piece.res === 'parts';
    const tool = isParts ? CHAINS[piece.chain ?? 'wood'].generators[0] : null;
    return (
      <Sheet title={isParts && tool ? `${t('partsFor')}: ${tool.icon} ${tr(tool.name)}` : tr(r.name[0])} onClose={onClose}>
        <p className="muted small">{isParts ? t('partsHint') : t('resAnyLevel')}</p>
        <ol className="ladder">
          {r.name.map((n, i) => (
            <li key={i} className={i + 1 === piece.level ? 'cur' : ''}>
              <span className="mini-piece"><PieceIcon p={{ ...piece, level: i + 1 }} /></span>
              <span className="grow">{tr(n)}</span>
              <b>
                {isParts
                  ? i + 1 === RES_MAX_LEVEL ? `→ ${tool?.icon}` : `${i + 1}/4`
                  : <>+{r.rewards[i]} {piece.res === 'coins' ? <Coin /> : piece.res === 'gems' ? '💎' : '⚡'}</>}
              </b>
            </li>
          ))}
        </ol>
      </Sheet>
    );
  }

  const c = CHAINS[piece.chain];
  const isGen = piece.kind === 'gen';
  return (
    <Sheet title={`${c.generators[0].icon} ${tr(c.title)}`} onClose={onClose}>
      <p className="muted small">{t('chainHint')}</p>
      <h3>{t('toolsCol')}</h3>
      <ol className="ladder">
        {c.generators.map((g, i) => {
          const sp = genSpawn(i + 1);
          const cur = isGen && piece.level === i + 1;
          return (
            <li key={i} className={`${cur ? 'cur' : ''} ${isGen && i + 1 < piece.level ? 'past' : ''}`}>
              <span className="emoji with-badge">{g.icon}<i>{genBadge(piece.chain, i + 1)}</i></span>
              <span className="grow">
                {tr(g.name)}
                <small>→ {c.items[sp.base - 1].icon} {t('level')} {sp.base}, {Math.round(sp.bonusChance * 100)}% {t('levelUpChance')}</small>
              </span>
              <b>{cur ? t('youAreHere') : i + 1}</b>
            </li>
          );
        })}
      </ol>
      <h3>{t('itemsCol')}</h3>
      <ol className="ladder">
        {c.items.map((it, i) => {
          const cur = !isGen && piece.level === i + 1;
          return (
            <li key={i} className={`${cur ? 'cur' : ''} ${!isGen && i + 1 < piece.level ? 'past' : ''}`}>
              <span className="emoji">{it.icon}</span>
              <span className="grow">{tr(it.name)}<small>{t('sellFor')} {2 ** i} <Coin /></small></span>
              <b>{cur ? t('youAreHere') : i + 1}</b>
            </li>
          );
        })}
      </ol>
    </Sheet>
  );
}
