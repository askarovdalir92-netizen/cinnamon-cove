import { Haptics, ImpactStyle } from '@capacitor/haptics';
import { isNative } from './platform';

export function tick(strong = false): void {
  if (isNative()) {
    Haptics.impact({ style: strong ? ImpactStyle.Medium : ImpactStyle.Light }).catch(() => undefined);
  } else if (navigator.vibrate) {
    navigator.vibrate(strong ? 18 : 8);
  }
}
