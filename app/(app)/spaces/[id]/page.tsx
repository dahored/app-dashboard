'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { ArrowDown, ArrowUp, FolderInput, CornerDownRight, ExternalLink, Home, ListPlus, Pencil, Plus, Trash2 } from 'lucide-react';
import { useActions } from '@/components/actions';
import { hasCardBody, SortableLinkCard } from '@/components/LinkCard';
import { Menu } from '@/components/Menu';
import { SortableList } from '@/components/Sortable';
import { useUI } from '@/components/ui';
import { useData } from '@/lib/data';
import { sectionIcon, SpaceIcon } from '@/lib/icons';
import type { Section } from '@/lib/types';
import { plural } from '@/lib/util';
import { useT } from '@/lib/i18n';

function SectionBlock({ section, index, total }: { section: Section; index: number; total: number }) {
  const data = useData();
  const ui = useUI();
  const t = useT();
  const { openAll, removeSection } = useActions();
  const [expanded, setExpanded] = useState<string | null>(null);
  const all = data.links.filter((l) => l.sectionId === section.id);
  const top = all.filter((l) => !l.parentId);
  const parent = top.find((l) => l.id === expanded);
  const children = parent ? all.filter((l) => l.parentId === parent.id) : [];
  const Icon = sectionIcon(section);
  const add = (parentId: string | null = null) =>
    ui.openDialog({ type: 'link', spaceId: section.spaceId, sectionId: section.id, parentId });

  return (
    <section className="block" id={section.id}>
      <div className="block-head">
        <h2>
          <Icon size={18} />
          {section.name}
        </h2>
        <span className="meta">{all.length}</span>
        <span className="grow" />
        <button type="button" className="btn sm" disabled={!all.length} onClick={() => openAll(all)}>
          <ExternalLink size={15} />
          {t('Abrir todo')}
        </button>
        <button type="button" className="btn sm" onClick={() => add()}>
          <Plus size={15} />
          {t('Acceso')}
        </button>
        <Menu
          label={t('Opciones de {name}', { name: section.name })}
          small
          items={[
            {
              label: t('Importar enlaces'),
              icon: ListPlus,
              onSelect: () => ui.openDialog({ type: 'import', spaceId: section.spaceId, sectionId: section.id }),
            },
            {
              label: t('Editar'),
              icon: Pencil,
              onSelect: () => ui.openDialog({ type: 'section', spaceId: section.spaceId, section }),
            },
            {
              label: t('Mover a otro espacio'),
              icon: FolderInput,
              onSelect: () => ui.openDialog({ type: 'moveSection', section }),
            },
            { label: t('Subir'), icon: ArrowUp, disabled: index === 0, onSelect: () => data.moveSection(section.id, -1) },
            {
              label: t('Bajar'),
              icon: ArrowDown,
              disabled: index === total - 1,
              onSelect: () => data.moveSection(section.id, 1),
            },
            { label: t('Borrar'), icon: Trash2, danger: true, onSelect: () => removeSection(section) },
          ]}
        />
      </div>

      {top.length === 0 ? (
        <button type="button" className="empty-row" onClick={() => add()}>
          <Plus size={17} />
          {t('Agregar el primer acceso')}
        </button>
      ) : (
        <SortableList id={`links-${section.id}`} layout="grid" ids={top.map((l) => l.id)} onReorder={data.reorderLinks}>
          <div className="grid">
            {top.map((l) => (
              <SortableLinkCard
                key={l.id}
                link={l}
                evenBody={top.some((x) => hasCardBody(x, data.links))}
                expanded={expanded === l.id}
                onToggleChildren={() => setExpanded((e) => (e === l.id ? null : l.id))}
              />
            ))}
          </div>
        </SortableList>
      )}

      {parent && children.length > 0 && (
        <div className="subpanel">
          <div className="block-head">
            <h3>
              <CornerDownRight size={16} />
              {t('Subcuentas de {name}', { name: parent.title })}
            </h3>
            <span className="meta">{children.length}</span>
            <span className="grow" />
            <button type="button" className="btn sm" onClick={() => openAll(children)}>
              <ExternalLink size={15} />
              {t('Abrir todo')}
            </button>
            <button type="button" className="btn sm" onClick={() => add(parent.id)}>
              <Plus size={15} />
              {t('Subcuenta')}
            </button>
          </div>
          <SortableList
            id={`children-${parent.id}`}
            layout="grid"
            ids={children.map((l) => l.id)}
            onReorder={data.reorderLinks}
          >
            <div className="grid">
              {children.map((l) => (
                <SortableLinkCard key={l.id} link={l} evenBody={children.some((x) => hasCardBody(x, data.links))} />
              ))}
            </div>
          </SortableList>
        </div>
      )}
    </section>
  );
}

export default function SpacePage() {
  const { id } = useParams<{ id: string }>();
  const filter = useSearchParams().get('section');
  const router = useRouter();
  const data = useData();
  const ui = useUI();
  const t = useT();
  const { openAll, removeSpace } = useActions();
  const space = data.spaces.find((s) => s.id === id);

  if (!space) {
    return (
      <div className="empty-page">
        <div className="empty-card">
          <h1>{t('Este espacio no existe')}</h1>
          <p>{t('Puede que lo hayas borrado desde otro dispositivo.')}</p>
          <div className="row">
            <Link className="btn primary" href="/">
              <Home size={16} />
              {t('Ir a Inicio')}
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const sections = data.sections.filter((s) => s.spaceId === space.id);
  const shown = filter ? sections.filter((s) => s.id === filter) : sections;
  const links = data.links.filter((l) => l.spaceId === space.id);
  const scope = filter ? links.filter((l) => l.sectionId === filter) : links;

  return (
    <div style={{ ['--c' as string]: space.color }}>
      <header className="page-head">
        <div className="page-title">
          <SpaceIcon icon={space.icon} size={28} />
          <h1>{space.name}</h1>
          <span className="meta">
            {plural(sections.length, 'sección', 'secciones')}, {plural(links.length, 'acceso', 'accesos')}
          </span>
        </div>
        <div className="row">
          <button type="button" className="btn" disabled={!scope.length} onClick={() => openAll(scope)}>
            <ExternalLink size={16} />
            {t('Abrir todo')}
          </button>
          <button
            type="button"
            className="btn primary"
            onClick={() => ui.openDialog({ type: 'section', spaceId: space.id })}
          >
            <Plus size={16} />
            {t('Nueva sección')}
          </button>
          <Menu
            label={t('Opciones de {name}', { name: space.name })}
            items={[
              { label: t('Editar espacio'), icon: Pencil, onSelect: () => ui.openDialog({ type: 'space', space }) },
              {
                label: t('Borrar espacio'),
                icon: Trash2,
                danger: true,
                onSelect: async () => {
                  if (await removeSpace(space)) router.push('/');
                },
              },
            ]}
          />
        </div>
      </header>

      {sections.length === 0 ? (
        <button
          type="button"
          className="empty-row"
          onClick={() => ui.openDialog({ type: 'section', spaceId: space.id })}
        >
          <Plus size={17} />
          {t('Crear la primera sección, por ejemplo Plataformas, Pagos o Cuentas')}
        </button>
      ) : (
        shown.map((s) => (
          <SectionBlock key={s.id} section={s} index={sections.indexOf(s)} total={sections.length} />
        ))
      )}
    </div>
  );
}
