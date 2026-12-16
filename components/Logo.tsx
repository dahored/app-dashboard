/** Marca de Cubby: una estanteria de cuatro compartimentos; el ultimo, abierto, espera lo siguiente. */
export function Logo({ size = 22, animated }: { size?: number; animated?: boolean }) {
  return (
    <svg className={`logo${animated ? ' animated' : ''}`} width={size} height={size} viewBox="0 0 24 24" aria-hidden>
      <rect className="logo-cell" x="1" y="1" width="10" height="10" rx="3" fill="#f5437f" />
      <rect className="logo-cell" x="13" y="1" width="10" height="10" rx="3" fill="#f59e0b" />
      <rect className="logo-cell" x="1" y="13" width="10" height="10" rx="3" fill="#3b82f6" />
      <rect
        className="logo-cell"
        x="14"
        y="14"
        width="8"
        height="8"
        rx="2.5"
        fill="none"
        stroke="#22c55e"
        strokeWidth="2"
      />
    </svg>
  );
}
