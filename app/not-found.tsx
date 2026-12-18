'use client';

import Link from 'next/link';
import { Home } from 'lucide-react';
import { Logo } from '@/components/Logo';
import { useT } from '@/lib/i18n';

/** Cualquier ruta que no existe cae aqui, en vez de la pagina 404 por defecto. */
export default function NotFound() {
  const t = useT();
  return (
    <main className="empty-page full">
      <div className="empty-card">
        <Logo size={36} />
        <h1>{t('Esta página no existe')}</h1>
        <p>{t('Revisa la dirección o vuelve a tus espacios.')}</p>
        <div className="row">
          <Link className="btn primary" href="/">
            <Home size={16} />
            {t('Ir a Inicio')}
          </Link>
        </div>
      </div>
    </main>
  );
}
