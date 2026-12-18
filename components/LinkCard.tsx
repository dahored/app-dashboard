'use client';

import { ChevronDown, CornerDownRight, Pencil, Star, Trash2 } from 'lucide-react';
import { kindOf, relationLabel, relationsOf } from '@/lib/links';
import { SignupIcon, signupMethod, type SignupMethod } from '@/lib/signup';
import { useData } from '@/lib/data';
import type { LinkItem } from '@/lib/types';
import { placeOf, PLACE_LABEL, plural, shortAddress } from '@/lib/util';
import { PlaceBadge } from './PlaceBadge';
import { useT } from '@/lib/i18n';
import { useActions } from './actions';
import { Favicon } from './Favicon';
import { Menu, type MenuItem } from './Menu';
import { useSortableItem, wasJustDragged } from './Sortable';
import { useUI } from './ui';

/** Si la tarjeta tiene algo que mostrar debajo de la cabecera. */
export function hasCardBody(link: LinkItem, links: LinkItem[]): boolean {
  return !!(link.alts?.length || link.note || link.signup?.method || relationsOf(link.id, links).length);
}

function CardBody({
  link,
  evenBody,
  context,
  color,
  expanded,
  onToggleChildren,
  drag,
}: {
  link: LinkItem;
  /** Mostrar la linea del cuerpo aunque este vacio, para alinear con las demas del grid. */
  evenBody?: boolean;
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
  const t = useT();
  const { removeLink } = useActions();
  const children = data.links.filter((l) => l.parentId === link.id).length;
  const related = relationsOf(link.id, data.links).map((r) => ({
    ...r,
    item: data.links.find((l) => l.id === r.to)!,
  }));
  const alts = link.alts ?? [];
  const secName = (sid: string) => data.sections.find((s) => s.id === sid)?.name ?? '';
  // "Cobras en Whop", "Pagos de Vyro"; los demas tipos: "Redes: TikTok".
  const linkText = (r: (typeof related)[number]) => {
    const label = relationLabel(r, secName(link.sectionId), secName(r.item.sectionId));
    return r.kind === 'pagos' ? `${label} ${r.item.title}` : `${label}: ${r.item.title}`;
  };

  const items: MenuItem[] = [
    {
      label: t('Editar'),
      icon: Pencil,
      onSelect: () => ui.openDialog({ type: 'link', spaceId: link.spaceId, sectionId: link.sectionId, link }),
    },
    ...(link.parentId
      ? []
      : [
          {
            label: t('Agregar subcuenta'),
            icon: CornerDownRight,
            onSelect: () =>
              ui.openDialog({ type: 'link', spaceId: link.spaceId, sectionId: link.sectionId, parentId: link.id }),
          },
        ]),
    { label: t('Borrar'), icon: Trash2, danger: true, onSelect: () => removeLink(link) },
  ];

  return (
    <div
      ref={drag?.ref}
      style={{ ...drag?.style, ...(color ? { ['--c' as string]: color } : null) }}
      {...drag?.listeners}
      className={`card stack${drag?.isDragging ? ' dragging' : ''}${link.favorite ? ' is-fav' : ''}`}
    >
      <div className="card-top">
      <a
        className="card-main"
        href={link.url}
        target="_blank"
        rel="noopener noreferrer"
        draggable={false}
        title={link.url}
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
            {/* Las de internet solo se etiquetan si la app tiene otras direcciones. */}
            {(placeOf(link.url) !== 'remote' || alts.length > 0) && <PlaceBadge place={placeOf(link.url)} />}
            <span className="trunc">{link.account || shortAddress(link.url)}</span>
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
            aria-label={plural(children, 'subcuenta', 'subcuentas')}
          >
            {children}
            <ChevronDown size={13} />
          </button>
        )}
        <button
          type="button"
          className="icon-btn sm star"
          aria-label={t(link.favorite ? 'Quitar de favoritos' : 'Agregar a favoritos')}
          aria-pressed={link.favorite}
          onClick={() => data.updateLink(link.id, { favorite: !link.favorite })}
        >
          <Star size={16} fill={link.favorite ? 'currentColor' : 'none'} />
        </button>
        <Menu items={items} label={t('Opciones de {name}', { name: link.title })} small />
      </div>
      </div>
      {(evenBody || alts.length > 0 || link.note || link.signup?.method || related.length > 0) && (
      <div className="card-body">
      {link.note && <p className="card-note">{link.note}</p>}
      {link.signup?.method && (
        <div className="card-signup" title={t('Cuenta creada con {method}', { method: t(signupMethod(link.signup.method).label) })}>
          <SignupIcon method={link.signup.method as SignupMethod} size={16} />
          <span className="trunc">{link.signup.id || t(signupMethod(link.signup.method).label)}</span>
        </div>
      )}
      {(alts.length > 0 || related.length > 0) && (
        <div className="card-links">
          {alts.map((u) => (
            <a
              key={u}
              className={`addr-chip ${placeOf(u)}`}
              href={u}
              target="_blank"
              rel="noopener noreferrer"
              draggable={false}
              title={t('Abrir ({place}): {url}', { place: t(PLACE_LABEL[placeOf(u)]).toLowerCase(), url: u })}
              onClick={(e) => {
                if (wasJustDragged()) e.preventDefault();
                else data.touchLinks([link.id]);
              }}
            >
              <PlaceBadge place={placeOf(u)} />
              <span className="trunc">{shortAddress(u)}</span>
            </a>
          ))}
          {related.map((r) => {
            const K = kindOf(r.kind).icon;
            return (
              <a
                key={r.to}
                className="link-chip"
                // Color del espacio donde vive la app enlazada.
                style={{ ['--c' as string]: data.spaces.find((s) => s.id === r.item.spaceId)?.color }}
                href={r.item.url}
                target="_blank"
                rel="noopener noreferrer"
                draggable={false}
                title={linkText(r)}
                aria-label={linkText(r)}
                onClick={(e) => {
                  if (wasJustDragged()) e.preventDefault();
                  else data.touchLinks([r.item.id]);
                }}
              >
                <K size={13} className="link-chip-kind" />
                <Favicon url={r.item.url} title={r.item.title} size={18} />
              </a>
            );
          })}
        </div>
      )}
      </div>
      )}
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
