import { Icon } from '../icons/Icon';

/** Монета — иконка Fluent 🪙 (одинаковая на всех устройствах). */
export function Coin({ size = '1.1em' }: { size?: string }) {
  return <Icon e="🪙" size={size} className="inline" />;
}
