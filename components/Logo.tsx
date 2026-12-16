/** Marca de DAHO Hub: tres accesos y el nodo central al que llegan. */
export function Logo({ size = 22 }: { size?: number }) {
  return (
    <svg className="logo" width={size} height={size} viewBox="0 0 24 24" aria-hidden>
      <rect x="1" y="1" width="10" height="10" rx="3" fill="#f5437f" />
      <rect x="13" y="1" width="10" height="10" rx="3" fill="#f59e0b" />
      <rect x="1" y="13" width="10" height="10" rx="3" fill="#3b82f6" />
      <circle cx="18" cy="18" r="5" fill="#22c55e" />
    </svg>
  );
}
