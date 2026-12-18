'use client';

import { usePathname } from 'next/navigation';
import { Logo } from './Logo';
import { useT } from '@/lib/i18n';

/** Pantalla de arranque mientras se verifica la sesion. */
export function Splash() {
  const t = useT();
  return (
    <main className="splash" role="status" aria-label={t('Cargando Cubby')}>
      <div className="splash-mark">
        <Logo size={56} animated />
        <span className="splash-name">Cubby</span>
      </div>
    </main>
  );
}

function CardSkeleton({ body }: { body?: boolean }) {
  return (
    <div className="card stack sk-card" aria-hidden>
      <div className="card-top">
        <div className="card-main">
          <span className="sk sk-icon" />
          <span className="card-text sk-lines">
            <span className="sk sk-line" style={{ width: '62%' }} />
            <span className="sk sk-line sm" style={{ width: '44%' }} />
          </span>
        </div>
      </div>
      {body && (
        <div className="card-body">
          <span className="sk sk-line sm" style={{ width: '78%' }} />
          <span className="sk-chips">
            <span className="sk sk-chip" />
            <span className="sk sk-chip" />
          </span>
        </div>
      )}
    </div>
  );
}

function BlockSkeleton({ cards, body }: { cards: number; body?: boolean }) {
  return (
    <section className="block" aria-hidden>
      <div className="block-head">
        <span className="sk sk-title" />
        <span className="grow" />
        <span className="sk sk-btn" />
        <span className="sk sk-btn" />
      </div>
      <div className="grid">
        {Array.from({ length: cards }, (_, i) => (
          <CardSkeleton key={i} body={body} />
        ))}
      </div>
    </section>
  );
}

/** Esqueleto de la pagina mientras llegan los datos de Firebase. */
export function PageSkeleton() {
  const home = usePathname() === '/';
  const t = useT();
  return (
    <div className="page-skeleton" role="status" aria-label={t('Cargando tus espacios')}>
      <header className="page-head">
        <div className="page-title">
          <span className="sk sk-h1" />
        </div>
        <div className="row">
          <span className="sk sk-btn lg" />
        </div>
      </header>
      {home && (
        <div className="stats">
          {Array.from({ length: 4 }, (_, i) => (
            <div key={i} className="stat sk-stat">
              <span className="stat-text">
                <span className="sk sk-line sm" style={{ width: 70 }} />
                <span className="sk sk-num" />
              </span>
            </div>
          ))}
        </div>
      )}
      <BlockSkeleton cards={4} body />
      <BlockSkeleton cards={3} />
    </div>
  );
}

/** Indicador circular para botones que esperan una respuesta. */
export function Spinner({ size = 16 }: { size?: number }) {
  return <span className="spinner" style={{ width: size, height: size }} aria-hidden />;
}
