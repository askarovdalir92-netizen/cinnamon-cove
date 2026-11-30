// Встроенные покупки через RevenueCat: один SDK для App Store и Google Play,
// проверка чеков на их стороне, дашборд выручки бесплатно до $2.5k MTR.
// В браузере работает заглушка, которая «покупает» без оплаты (только для демо).

import { SHOP_PRODUCTS } from '../game/config';
import { isNative, platform } from './platform';
import { track } from './analytics';

// Ключи из RevenueCat → Project settings → API keys (публичные, их можно хранить в клиенте).
const RC_KEYS = {
  ios: import.meta.env.VITE_RC_IOS_KEY ?? '',
  android: import.meta.env.VITE_RC_ANDROID_KEY ?? '',
};

let ready = false;
const prices = new Map<string, string>();

export async function initIAP(): Promise<void> {
  if (!isNative() || ready) return;
  const p = platform();
  const apiKey = p === 'ios' ? RC_KEYS.ios : RC_KEYS.android;
  if (!apiKey) {
    console.warn('[iap] RevenueCat key is missing — purchases disabled');
    return;
  }
  const { Purchases } = await import('@revenuecat/purchases-capacitor');
  await Purchases.configure({ apiKey });
  const { products } = await Purchases.getProducts({
    productIdentifiers: SHOP_PRODUCTS.map((x) => x.id),
    type: 'NON_SUBSCRIPTION' as never,
  });
  products.forEach((pr) => prices.set(pr.identifier, pr.priceString));
  ready = true;
}

/** Локализованная цена из стора; в вебе — fallback из конфига. */
export function priceOf(productId: string): string {
  return prices.get(productId) ?? SHOP_PRODUCTS.find((p) => p.id === productId)?.fallbackPrice ?? '';
}

export type PurchaseOutcome = 'success' | 'cancelled' | 'error';

export async function purchase(productId: string): Promise<PurchaseOutcome> {
  track('iap_start', { productId });
  if (!isNative()) {
    // Веб-демо: имитация оплаты.
    await new Promise((r) => setTimeout(r, 600));
    track('iap_success', { productId, mock: true });
    return 'success';
  }
  if (!ready) return 'error';
  try {
    const { Purchases } = await import('@revenuecat/purchases-capacitor');
    const { products } = await Purchases.getProducts({ productIdentifiers: [productId], type: 'NON_SUBSCRIPTION' as never });
    if (!products[0]) return 'error';
    await Purchases.purchaseStoreProduct({ product: products[0] });
    track('iap_success', { productId });
    return 'success';
  } catch (e: unknown) {
    const cancelled = typeof e === 'object' && e !== null && 'userCancelled' in e && (e as { userCancelled?: boolean }).userCancelled;
    track(cancelled ? 'iap_cancel' : 'iap_error', { productId });
    return cancelled ? 'cancelled' : 'error';
  }
}

/** Восстановление покупок — обязательная кнопка для App Store, если есть разовые товары. */
export async function restorePurchases(): Promise<string[]> {
  if (!isNative() || !ready) return [];
  const { Purchases } = await import('@revenuecat/purchases-capacitor');
  const { customerInfo } = await Purchases.restorePurchases();
  return customerInfo.nonSubscriptionTransactions.map((t) => t.productIdentifier);
}
