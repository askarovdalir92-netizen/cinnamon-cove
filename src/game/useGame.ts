import { useCallback, useEffect, useRef, useState } from 'react';
import { createInitialState, migrate, regenEnergy } from './engine';
import type { GameError, GameEvent, GameState, Result } from './types';
import { loadSave, writeSave } from '../services/storage';

export interface GameApi {
  state: GameState | null;
  now: number;
  /** Применяет функцию движка. Возвращает события или ошибку. */
  run: (fn: (s: GameState, now: number) => Result) => { events: GameEvent[]; error?: GameError };
  replace: (s: GameState) => void;
}

export function useGame(): GameApi {
  const [state, setState] = useState<GameState | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const ref = useRef<GameState | null>(null);

  // Загрузка сохранения + начисление энергии за время офлайна.
  useEffect(() => {
    loadSave().then((raw) => {
      const t = Date.now();
      const s = regenEnergy(raw ? migrate(raw, t) : createInitialState(t), t);
      ref.current = s;
      setState(s);
    });
  }, []);

  // Тик раз в секунду: таймер энергии.
  useEffect(() => {
    const id = setInterval(() => {
      const t = Date.now();
      setNow(t);
      if (ref.current) {
        const s = regenEnergy(ref.current, t);
        if (s !== ref.current) {
          ref.current = s;
          setState(s);
        }
      }
    }, 1000);
    return () => clearInterval(id);
  }, []);

  // Автосохранение с задержкой.
  useEffect(() => {
    if (!state) return;
    const id = setTimeout(() => writeSave(state), 300);
    return () => clearTimeout(id);
  }, [state]);

  // Сохранение при сворачивании приложения.
  useEffect(() => {
    const onHide = () => document.visibilityState === 'hidden' && ref.current && writeSave(ref.current);
    document.addEventListener('visibilitychange', onHide);
    return () => document.removeEventListener('visibilitychange', onHide);
  }, []);

  const run = useCallback<GameApi['run']>((fn) => {
    if (!ref.current) return { events: [] };
    const res = fn(ref.current, Date.now());
    if (!res.ok) return { events: [], error: res.error };
    ref.current = res.state;
    setState(res.state);
    return { events: res.events };
  }, []);

  const replace = useCallback((s: GameState) => {
    ref.current = s;
    setState(s);
  }, []);

  return { state, now, run, replace };
}
