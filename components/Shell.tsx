'use client';

import { Suspense, useEffect, useState } from 'react';
import { Menu as MenuIcon, Search } from 'lucide-react';
import { useAuth } from '@/lib/auth';
import { DataProvider, useData } from '@/lib/data';
import { useT } from '@/lib/i18n';
import { ShortProvider } from '@/lib/short';
import { CommandPalette } from './CommandPalette';
import { Dialogs } from './Dialogs';
import { Login } from './Login';
import { PageSkeleton, Splash } from './Loading';
import { Logo } from './Logo';
import { Sidebar } from './Sidebar';
import { UIProvider, useUI } from './ui';

function Frame({ children }: { children: React.ReactNode }) {
  const { config } = useAuth();
  const data = useData();
  const ui = useUI();
  const [navOpen, setNavOpen] = useState(false);
  const t = useT();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        ui.setPaletteOpen(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [ui]);

  return (
    <div className="shell">
      <Suspense>
        <Sidebar open={navOpen} onClose={() => setNavOpen(false)} />
      </Suspense>
      <div className="main">
        <div className="topbar">
          <button type="button" className="icon-btn" aria-label={t('Abrir menú')} onClick={() => setNavOpen(true)}>
            <MenuIcon size={20} />
          </button>
          <span className="topbar-title">
            <Logo size={20} />
            Cubby
          </span>
          <button type="button" className="icon-btn" aria-label={t('Buscar')} onClick={() => ui.setPaletteOpen(true)}>
            <Search size={20} />
          </button>
        </div>
        {!config && (
          <div className="notice">
            {t('Modo local: Firebase no está configurado. Los datos se guardan solo en este navegador.')}
          </div>
        )}
        {data.failed && <div className="notice error">{t(data.failed)}</div>}
        <div className="content">{data.ready ? <Suspense>{children}</Suspense> : <PageSkeleton />}</div>
      </div>
      <Dialogs />
      {ui.paletteOpen && <CommandPalette />}
    </div>
  );
}

export function Shell({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <Splash />;
  if (!user) return <Login />;
  return (
    <DataProvider>
      <ShortProvider>
        <UIProvider>
          <Frame>{children}</Frame>
        </UIProvider>
      </ShortProvider>
    </DataProvider>
  );
}
