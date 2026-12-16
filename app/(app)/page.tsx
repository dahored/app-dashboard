'use client';

import Link from 'next/link';
import { ExternalLink, Plus } from 'lucide-react';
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

  if (data.spaces.length === 0) {
    return (
      <div className="empty-page">
        <h1>Empieza por crear un espacio</h1>
        <p>
          Un espacio agrupa un área de tu trabajo, por ejemplo Clipping. Dentro creas secciones como
          Plataformas, Pagos y Cuentas, y en cada una guardas tus accesos.
        </p>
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
    );
  }

  return (
    <>
      <header className="page-head">
        <div className="page-title">
          <h1>Inicio</h1>
          <span className="meta">
            {plural(data.spaces.length, 'espacio', 'espacios')} · {plural(data.links.length, 'acceso', 'accesos')}
          </span>
        </div>
        <div className="row">
          <button type="button" className="btn primary" onClick={() => ui.openDialog({ type: 'space' })}>
            <Plus size={15} />
            Nuevo espacio
          </button>
        </div>
      </header>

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
              <LinkCard key={l.id} link={l} context={spaceName(l.spaceId)} />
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
              <LinkCard key={l.id} link={l} context={spaceName(l.spaceId)} />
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
              <div className="card" key={s.id}>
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
