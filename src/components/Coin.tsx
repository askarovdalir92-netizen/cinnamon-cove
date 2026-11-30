/** Своя монета вместо эмодзи 🪙: на части Android он рисуется серым кругом, похожим на луну. */
export function Coin({ size = '1em' }: { size?: string }) {
  return (
    <svg className="coin" width={size} height={size} viewBox="0 0 24 24" aria-label="coins" role="img">
      <circle cx="12" cy="12" r="11" fill="#e0a100" />
      <circle cx="12" cy="12" r="9" fill="#ffcf33" />
      <circle cx="12" cy="12" r="6.5" fill="none" stroke="#e0a100" strokeWidth="1.4" />
      <path d="M8.5 8.2a4.5 4.5 0 0 1 4.5-1.7" stroke="#fff3b0" strokeWidth="1.6" fill="none" strokeLinecap="round" />
    </svg>
  );
}
