'use client';

import Link from 'next/link';
import { ExternalLink, Layers, Link2, Plus, Star, Zap } from 'lucide-react';
import { useActions } from '@/components/actions';
import { LinkCard } from '@/components/LinkCard';
import { useUI } from '@/components/ui';
import { useData } from '@/lib/data';
import { plural } from '@/lib/util';

export default function HomePage() {
  const data = useData();
  const ui = useUI();
  const { openAll } = useActions();
  const spaceName = (id: string) => data.spaces.find((s) => s.id === id)?.name ?? '';
  const favorites = data.links.filter((l) => l.favorite);
  const recent = data.links
    .filter((l) => l.lastOpenedAt)
    .sort((a, b) => (b.lastOpenedAt ?? 0) - (a.lastOpenedAt ?? 0))
    .slice(0, 8);

  const colorOf = (id: string) => data.spaces.find((s) => s.id === id)?.color;
  const dayStart = new Date().setHours(0, 0, 0, 0);
  const stats = [
    { label: 'Espacios', value: data.spaces.length, icon: Layers, color: '#7c5cf6' },
    { label: 'Accesos', value: data.links.length, icon: Link2, color: '#3b82f6' },
    { label: 'Favoritos', value: favorites.length, icon: Star, color: '#f59e0b' },
    {
      label: 'Abiertos hoy',
      value: data.links.filter((l) => (l.lastOpenedAt ?? 0) >= dayStart).length,
      icon: Zap,
      color: '#f5437f',
    },
  ];

  if (data.spaces.length === 0) {
    return (
      <div className="empty-page">
        <div className="empty-card">
          <span className="brand-mark lg" aria-hidden />
          <h1>Empieza por crear un espacio</h1>
          <p>Organiza tus pestañas en tres niveles. Todo lo creas, renombras y ordenas tú.</p>
          <div className="empty-steps">
            <div className="empty-step" style={{ ['--c' as string]: '#f5437f' }}>
              <b>1. Espacio</b>
              <span>Clipping, Streaming…</span>
            </div>
            <div className="empty-step" style={{ ['--c' as string]: '#7c5cf6' }}>
              <b>2. Secciones</b>
              <span>Plataformas, Pagos, Cuentas</span>
            </div>
            <div className="empty-step" style={{ ['--c' as string]: '#3b82f6' }}>
              <b>3. Accesos</b>
              <span>Tus enlaces y cuentas</span>
            </div>
          </div>
          <div className="row">
            <button type="button" className="btn primary" onClick={() => ui.openDialog({ type: 'space' })}>
              <Plus size={15} />
              Nuevo espacio
            </button>
            <button type="button" className="btn" onClick={() => data.seedTemplate()}>
              Usar estructura sugerida
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      <header className="page-head">
        <div className="page-title">
          <h1>Inicio</h1>
        </div>
        <div className="row">
          <button type="button" className="btn primary" onClick={() => ui.openDialog({ type: 'space' })}>
            <Plus size={15} />
            Nuevo espacio
          </button>
        </div>
      </header>

      <div className="stats">
        {stats.map((st) => (
          <div className="stat" key={st.label} style={{ ['--c' as string]: st.color }}>
            <span className="stat-text">
              <span className="stat-label">{st.label}</span>
              <span className="stat-value">{st.value}</span>
            </span>
            <st.icon size={22} />
          </div>
        ))}
      </div>

      {favorites.length > 0 && (
        <section className="block">
          <div className="block-head">
            <h2>Favoritos</h2>
            <span className="meta">{favorites.length}</span>
            <span className="grow" />
            <button type="button" className="btn sm" onClick={() => openAll(favorites)}>
              <ExternalLink size={14} />
              Abrir todo
            </button>
          </div>
          <div className="grid">
            {favorites.map((l) => (
              <LinkCard key={l.id} link={l} context={spaceName(l.spaceId)} color={colorOf(l.spaceId)} />
            ))}
          </div>
        </section>
      )}

      {recent.length > 0 && (
        <section className="block">
          <div className="block-head">
            <h2>Recientes</h2>
          </div>
          <div className="grid">
            {recent.map((l) => (
              <LinkCard key={l.id} link={l} context={spaceName(l.spaceId)} color={colorOf(l.spaceId)} />
            ))}
          </div>
        </section>
      )}

      <section className="block">
        <div className="block-head">
          <h2>Espacios</h2>
          <span className="meta">{data.spaces.length}</span>
        </div>
        <div className="grid">
          {data.spaces.map((s) => {
            const links = data.links.filter((l) => l.spaceId === s.id);
            const nSec = data.sections.filter((x) => x.spaceId === s.id).length;
            return (
              <div className="card tint" key={s.id} style={{ ['--c' as string]: s.color }}>
                <Link className="card-main" href={`/s/${s.id}`}>
                  <span className="dot lg" style={{ background: s.color }} />
                  <span className="card-text">
                    <span className="card-title">{s.name}</span>
                    <span className="card-sub">
                      {plural(nSec, 'sección', 'secciones')} · {plural(links.length, 'acceso', 'accesos')}
                    </span>
                  </span>
                </Link>
                <div className="card-actions">
                  <button
                    type="button"
                    className="icon-btn sm"
                    aria-label={`Abrir todo ${s.name}`}
                    title="Abrir todo"
                    disabled={!links.length}
                    onClick={() => openAll(links)}
                  >
                    <ExternalLink size={15} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </>
  );
}
