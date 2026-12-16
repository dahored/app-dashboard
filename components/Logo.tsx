/** Marca de Cubby: una estanteria de cuatro compartimentos; el ultimo, abierto, espera lo siguiente. */
export function Logo({ size = 22 }: { size?: number }) {
  return (
    <svg className="logo" width={size} height={size} viewBox="0 0 24 24" aria-hidden>
      <rect x="1" y="1" width="10" height="10" rx="3" fill="#f5437f" />
      <rect x="13" y="1" width="10" height="10" rx="3" fill="#f59e0b" />
      <rect x="1" y="13" width="10" height="10" rx="3" fill="#3b82f6" />
      <rect x="14" y="14" width="8" height="8" rx="2.5" fill="none" stroke="#22c55e" strokeWidth="2" />
    </svg>
  );
}
