'use client';

import { ChevronDown, CornerDownRight, Pencil, Star, Trash2 } from 'lucide-react';
import { kindOf, relationLabel, relationsOf } from '@/lib/links';
import { useData } from '@/lib/data';
import type { LinkItem } from '@/lib/types';
import { hostOf } from '@/lib/util';
import { useActions } from './actions';
import { Favicon } from './Favicon';
import { Menu, type MenuItem } from './Menu';
import { useSortableItem, wasJustDragged } from './Sortable';
import { useUI } from './ui';

function CardBody({
  link,
  context,
  color,
  expanded,
  onToggleChildren,
  drag,
}: {
  link: LinkItem;
  /** Texto extra bajo el titulo (por ejemplo el espacio, en Inicio). */
  context?: string;
  /** Color del espacio, cuando la tarjeta se muestra fuera de el. */
  color?: string;
  expanded?: boolean;
  onToggleChildren?: () => void;
  drag?: ReturnType<typeof useSortableItem>;
}) {
  const data = useData();
  const ui = useUI();
  const { removeLink } = useActions();
  const children = data.links.filter((l) => l.parentId === link.id).length;
  const related = relationsOf(link.id, data.links).map((r) => ({
    ...r,
    item: data.links.find((l) => l.id === r.to)!,
  }));
  const FirstIcon = related.length ? kindOf(related[0].kind).icon : null;

  const items: MenuItem[] = [
    {
      label: 'Editar',
      icon: Pencil,
      onSelect: () => ui.openDialog({ type: 'link', spaceId: link.spaceId, sectionId: link.sectionId, link }),
    },
    ...(link.parentId
      ? []
      : [
          {
            label: 'Agregar subcuenta',
            icon: CornerDownRight,
            onSelect: () =>
              ui.openDialog({ type: 'link', spaceId: link.spaceId, sectionId: link.sectionId, parentId: link.id }),
          },
        ]),
    { label: 'Borrar', icon: Trash2, danger: true, onSelect: () => removeLink(link) },
  ];

  return (
    <div
      ref={drag?.ref}
      style={{ ...drag?.style, ...(color ? { ['--c' as string]: color } : null) }}
      {...drag?.listeners}
      className={`card${drag?.isDragging ? ' dragging' : ''}${link.favorite ? ' is-fav' : ''}`}
    >
      <a
        className="card-main"
        href={link.url}
        target="_blank"
        rel="noopener noreferrer"
        draggable={false}
        title={link.note || link.url}
        onClick={(e) => {
          if (wasJustDragged()) {
            e.preventDefault();
            return;
          }
          data.touchLinks([link.id]);
        }}
      >
        <Favicon url={link.url} title={link.title} size={28} />
        <span className="card-text">
          <span className="card-title">{link.title}</span>
          <span className="card-sub">
            <span className="trunc">{link.account || hostOf(link.url)}</span>
            {related.length > 0 && (
              <span
                className="card-tag"
                title={related
                  .map((r) => {
                    const sec = (sid: string) => data.sections.find((s) => s.id === sid)?.name ?? '';
                    return `${relationLabel(r, sec(link.sectionId), sec(r.item.sectionId))} ${r.item.title}`;
                  })
                  .join('\n')}
              >
                {FirstIcon && <FirstIcon size={13} />}
                <span className="trunc">{related[0].item.title}</span>
                {related.length > 1 && <span className="card-more">+{related.length - 1}</span>}
              </span>
            )}
            {context && (
              <span className="card-tag">
                <span className="dot" style={{ background: 'var(--c)' }} />
                {context}
              </span>
            )}
          </span>
        </span>
      </a>
      <div className="card-actions">
        {children > 0 && onToggleChildren && (
          <button
            type="button"
            className={`chip-btn${expanded ? ' on' : ''}`}
            onClick={onToggleChildren}
            aria-expanded={expanded}
            aria-label={`${children} subcuentas`}
          >
            {children}
            <ChevronDown size={13} />
          </button>
        )}
        <button
          type="button"
          className="icon-btn sm star"
          aria-label={link.favorite ? 'Quitar de favoritos' : 'Agregar a favoritos'}
          aria-pressed={link.favorite}
          onClick={() => data.updateLink(link.id, { favorite: !link.favorite })}
        >
          <Star size={16} fill={link.favorite ? 'currentColor' : 'none'} />
        </button>
        <Menu items={items} label={`Opciones de ${link.title}`} small />
      </div>
    </div>
  );
}

export function LinkCard(props: Omit<Parameters<typeof CardBody>[0], 'drag'>) {
  return <CardBody {...props} />;
}

export function SortableLinkCard(props: Omit<Parameters<typeof CardBody>[0], 'drag'>) {
  const drag = useSortableItem(props.link.id);
  return <CardBody {...props} drag={drag} />;
}
