'use client';

import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Home, LogOut, Moon, Plus, QrCode, Search, Sun } from 'lucide-react';
import { useAuth } from '@/lib/auth';
import { useData } from '@/lib/data';
import { useShort } from '@/lib/short';
import { useLang, useT } from '@/lib/i18n';
import { sectionIcon, SpaceIcon } from '@/lib/icons';
import type { Space } from '@/lib/types';
import { Logo } from './Logo';
import { SortableList, useSortableItem, wasJustDragged } from './Sortable';
import { useUI } from './ui';

function SpaceRow({
  space,
  active,
  expanded,
  onToggle,
  onNavigate,
}: {
  space: Space;
  active: boolean;
  /** Abierto o cerrado a mano con el icono; si no se ha tocado, se abre el espacio actual. */
  expanded: boolean | undefined;
  onToggle: (open: boolean) => void;
  onNavigate: () => void;
}) {
  const data = useData();
  const t = useT();
  const params = useSearchParams();
  const drag = useSortableItem(space.id);
  const sections = data.sections.filter((s) => s.spaceId === space.id);
  const count = data.links.filter((l) => l.spaceId === space.id).length;
  const current = params.get('section');
  const isOpen = sections.length > 0 && (expanded ?? active);

  return (
    <li
      ref={drag.ref}
      style={{ ...drag.style, ['--c' as string]: space.color }}
      className={`nav-group${isOpen ? ' open' : ''}${drag.isDragging ? ' dragging' : ''}`}
    >
      <div className={`nav-item space-row${active ? ' current' : ''}${active && !current ? ' active' : ''}`}>
        {/* El icono abre o cierra las secciones sin salir de la pagina. */}
        <button
          type="button"
          className="nav-icon-btn"
          disabled={!sections.length}
          aria-expanded={sections.length ? isOpen : undefined}
          aria-label={t(isOpen ? 'Ocultar secciones de {name}' : 'Mostrar secciones de {name}', { name: space.name })}
          title={sections.length ? t(isOpen ? 'Ocultar secciones' : 'Mostrar secciones') : undefined}
          onClick={() => onToggle(!isOpen)}
        >
          <SpaceIcon icon={space.icon} size={18} />
        </button>
        <Link
          href={`/spaces/${space.id}`}
          className="nav-link"
          draggable={false}
          {...drag.listeners}
          onClick={(e) => {
            if (wasJustDragged()) e.preventDefault();
            else onNavigate();
          }}
        >
          <span className="nav-label">{space.name}</span>
          <span className="nav-count">{count}</span>
        </Link>
      </div>
      {isOpen && (
        <ul className="nav-sub">
          {sections.map((s) => {
            const Icon = sectionIcon(s);
            return (
            <li key={s.id}>
              <Link
                href={`/spaces/${space.id}?section=${s.id}`}
                className={`nav-item sub${current === s.id ? ' active' : ''}`}
                onClick={onNavigate}
              >
                <Icon size={15} className="sp-icon" />
                <span className="nav-label">{s.name}</span>
                <span className="nav-count">{data.links.filter((l) => l.sectionId === s.id).length}</span>
              </Link>
            </li>
            );
          })}
        </ul>
      )}
    </li>
  );
}

export function Sidebar({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { user, config, signOut, canShorten } = useAuth();
  const data = useData();
  const short = useShort();
  const t = useT();
  const { lang, setLang } = useLang();
  const ui = useUI();
  const pathname = usePathname();
  const [dark, setDark] = useState(false);
  // Espacios abiertos o cerrados con el icono; se recuerda en este navegador.
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  useEffect(() => {
    try {
      setExpanded(JSON.parse(localStorage.getItem('app-dashboard:nav') ?? '{}'));
    } catch {}
  }, []);
  const toggleSpace = (id: string, open: boolean) =>
    setExpanded((prev) => {
      const next = { ...prev, [id]: open };
      try {
        localStorage.setItem('app-dashboard:nav', JSON.stringify(next));
      } catch {}
      return next;
    });

  useEffect(() => setDark(document.documentElement.dataset.theme === 'dark'), []);

  const toggleTheme = () => {
    const next = !dark;
    setDark(next);
    if (next) document.documentElement.dataset.theme = 'dark';
    else delete document.documentElement.dataset.theme;
    try {
      localStorage.setItem('app-dashboard:theme', next ? 'dark' : 'light');
    } catch {}
  };

  return (
    <>
      {open && <div className="scrim" onClick={onClose} />}
      <aside className={`sidebar${open ? ' open' : ''}`}>
        <div className="side-top">
          <Link href="/" className="brand" onClick={onClose}>
            <Logo />
            Cubby
          </Link>
          <button type="button" className="search-btn" onClick={() => ui.setPaletteOpen(true)}>
            <Search size={17} />
            <span>{t('Buscar')}</span>
            <kbd>Ctrl K</kbd>
          </button>
        </div>

        <nav className="side-nav" aria-label={t('Principal')}>
          <Link href="/" className={`nav-item${pathname === '/' ? ' active' : ''}`} onClick={onClose}>
            <Home size={18} />
            <span className="nav-label">{t('Inicio')}</span>
          </Link>
          {canShorten && (
          <Link
            href="/links"
            className={`nav-item${pathname.startsWith('/links') ? ' active' : ''}`}
            onClick={onClose}
          >
            <QrCode size={18} />
            <span className="nav-label">{t('Enlaces')}</span>
            {short.items.length > 0 && <span className="nav-count">{short.items.length}</span>}
          </Link>
          )}

          <div className="nav-head">
            <span>{t('Espacios')}</span>
            <button
              type="button"
              className="icon-btn sm"
              aria-label={t('Nuevo espacio')}
              onClick={() => ui.openDialog({ type: 'space' })}
            >
              <Plus size={17} />
            </button>
          </div>

          {!data.ready ? (
            <div className="nav-skeleton" aria-hidden>
              {[64, 52, 70].map((w) => (
                <div key={w} className="nav-item">
                  <span className="sk sk-icon" />
                  <span className="sk sk-line" style={{ width: `${w}%` }} />
                </div>
              ))}
            </div>
          ) : data.spaces.length === 0 ? (
            <p className="nav-empty">{t('Aún no tienes espacios.')}</p>
          ) : (
            <SortableList
              id="spaces"
              layout="list"
              ids={data.spaces.map((s) => s.id)}
              onReorder={data.reorderSpaces}
            >
              <ul className="nav-list">
                {data.spaces.map((s) => (
                  <SpaceRow
                    key={s.id}
                    space={s}
                    active={pathname === `/spaces/${s.id}`}
                    expanded={expanded[s.id]}
                    onToggle={(open) => toggleSpace(s.id, open)}
                    onNavigate={onClose}
                  />
                ))}
              </ul>
            </SortableList>
          )}
        </nav>

        <div className="side-user">
          {user?.photo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img className="avatar" src={user.photo} alt="" referrerPolicy="no-referrer" />
          ) : (
            <span className="avatar letter">{user?.name.charAt(0).toUpperCase()}</span>
          )}
          <span className="user-text">
            <span className="user-name">{user?.name}</span>
            <span className="user-mail">{user?.email}</span>
          </span>
          <button
            type="button"
            className="icon-btn sm"
            aria-label={t(dark ? 'Usar tema claro' : 'Usar tema oscuro')}
            title={t(dark ? 'Tema claro' : 'Tema oscuro')}
            onClick={toggleTheme}
          >
            {dark ? <Sun size={17} /> : <Moon size={17} />}
          </button>
          <button
            type="button"
            className="icon-btn sm lang-btn"
            aria-label={t('Cambiar idioma a inglés')}
            title={t('Cambiar idioma a inglés')}
            onClick={() => setLang(lang === 'es' ? 'en' : 'es')}
          >
            {lang === 'es' ? 'EN' : 'ES'}
          </button>
          {config && (
            <button type="button" className="icon-btn sm" aria-label={t('Cerrar sesión')} title={t('Cerrar sesión')} onClick={signOut}>
              <LogOut size={17} />
            </button>
          )}
        </div>
      </aside>
    </>
  );
}
