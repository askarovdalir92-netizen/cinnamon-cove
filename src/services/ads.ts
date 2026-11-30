// Реклама за вознаграждение через Google AdMob.
// Сейчас стоят ТЕСТОВЫЕ id Google — перед релизом замените на свои из кабинета AdMob.
// В браузере показывается имитация ролика.

import { isNative, platform } from './platform';
import { track } from './analytics';

const TEST_IDS = { ios: 'ca-app-pub-3940256099942544/1712485313', android: 'ca-app-pub-3940256099942544/5224354917' };
const REAL_IDS = {
  ios: (import.meta.env.VITE_ADMOB_REWARDED_IOS as string) || '',
  android: (import.meta.env.VITE_ADMOB_REWARDED_ANDROID as string) || '',
};

let initialized = false;

export async function initAds(): Promise<void> {
  if (!isNative() || initialized) return;
  const { AdMob } = await import('@capacitor-community/admob');
  await AdMob.initialize();
  // GDPR/UMP: форма согласия для пользователей из ЕС/UK (требование Google).
  try {
    const info = await AdMob.requestConsentInfo();
    if (info.isConsentFormAvailable && info.status === 'REQUIRED') await AdMob.showConsentForm();
  } catch {
    /* форма не настроена в AdMob — пропускаем */
  }
  // iOS 14.5+: запрос App Tracking Transparency. Текст задаётся в Info.plist.
  if (platform() === 'ios') await AdMob.requestTrackingAuthorization().catch(() => undefined);
  initialized = true;
}

/** Показывает ролик. true — пользователь досмотрел и заслужил награду. */
export async function showRewarded(onMockStart?: () => void): Promise<boolean> {
  track('ad_request', { placement: 'energy' });
  if (!isNative()) {
    onMockStart?.();
    await new Promise((r) => setTimeout(r, 2000));
    track('ad_reward', { placement: 'energy', mock: true });
    return true;
  }
  try {
    const { AdMob } = await import('@capacitor-community/admob');
    const p = platform() === 'ios' ? 'ios' : 'android';
    const real = REAL_IDS[p];
    await AdMob.prepareRewardVideoAd({ adId: real || TEST_IDS[p], isTesting: !real || import.meta.env.DEV });
    const reward = await AdMob.showRewardVideoAd();
    const earned = !!reward && reward.amount > 0;
    track(earned ? 'ad_reward' : 'ad_skip', { placement: 'energy' });
    return earned;
  } catch {
    track('ad_error', { placement: 'energy' });
    return false;
  }
}
