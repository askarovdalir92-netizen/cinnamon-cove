import { Preferences } from '@capacitor/preferences';
import { isNative } from './platform';

// На устройстве — нативное хранилище (iOS может чистить localStorage WebView),
// в браузере — localStorage. Для облачных сохранений позже добавьте синк с бэкендом.

const KEY = 'cinnamon-cove-save';

export async function loadSave(): Promise<unknown | null> {
  try {
    const raw = isNative() ? (await Preferences.get({ key: KEY })).value : localStorage.getItem(KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export async function writeSave(data: unknown): Promise<void> {
  const raw = JSON.stringify(data);
  try {
    if (isNative()) await Preferences.set({ key: KEY, value: raw });
    else localStorage.setItem(KEY, raw);
  } catch {
    // Хранилище недоступно (приватный режим и т.п.) — играем без сохранения.
  }
}

export async function clearSave(): Promise<void> {
  try {
    if (isNative()) await Preferences.remove({ key: KEY });
    else localStorage.removeItem(KEY);
  } catch {
    /* noop */
  }
}
