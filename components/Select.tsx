'use client';

import { Fragment, useMemo, useRef, useState } from 'react';
import {
  autoUpdate,
  flip,
  FloatingFocusManager,
  FloatingPortal,
  offset,
  size,
  useClick,
  useDismiss,
  useFloating,
  useInteractions,
  useListNavigation,
  useRole,
  useTypeahead,
} from '@floating-ui/react';
import { useT } from '@/lib/i18n';
import { Check, ChevronDown, Search } from 'lucide-react';

export type SelectOption = {
  value: string;
  label: string;
  /** Encabezado bajo el que se agrupa (las opciones deben venir ordenadas por grupo). */
  group?: string;
  icon?: React.ReactNode;
  /** Texto secundario a la derecha, por ejemplo el dominio. */
  hint?: string;
  /** Se muestra pero no se puede elegir. */
  disabled?: boolean;
};

const norm = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '');

/** Selector con lista flotante (Floating UI): iconos, grupos y busqueda cuando hay muchas opciones. */
export function Select({
  value,
  onChange,
  options,
  disabled,
  placeholder: placeholderProp,
  label,
}: {
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
  disabled?: boolean;
  placeholder?: string;
  /** Nombre accesible del selector. */
  label: string;
}) {
  const t = useT();
  const placeholder = placeholderProp ?? t('Elegir');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState<number | null>(null);
  const [q, setQ] = useState('');
  const searchable = options.length > 8;
  const listRef = useRef<(HTMLElement | null)[]>([]);
  const searchRef = useRef<HTMLInputElement>(null);

  const filtered = useMemo(() => {
    const query = norm(q.trim());
    if (!query) return options;
    return options.filter((o) => norm(`${o.label} ${o.group ?? ''} ${o.hint ?? ''}`).includes(query));
  }, [q, options]);
  const labels = useMemo(() => filtered.map((o) => o.label), [filtered]);
  const selectedIndex = filtered.findIndex((o) => o.value === value);
  const current = options.find((o) => o.value === value);

  const { refs, floatingStyles, context } = useFloating({
    open,
    onOpenChange: (next) => {
      setOpen(next);
      if (!next) setQ('');
    },
    placement: 'bottom-start',
    whileElementsMounted: autoUpdate,
    middleware: [
      offset(6),
      flip({ padding: 12 }),
      size({
        padding: 12,
        apply({ rects, availableHeight, elements }) {
          Object.assign(elements.floating.style, {
            width: `${Math.max(rects.reference.width, 240)}px`,
            maxHeight: `${Math.max(160, Math.min(360, availableHeight))}px`,
          });
        },
      }),
    ],
  });

  const { getReferenceProps, getFloatingProps, getItemProps } = useInteractions([
    useClick(context, { enabled: !disabled }),
    useDismiss(context),
    useRole(context, { role: 'listbox' }),
    useListNavigation(context, {
      listRef,
      activeIndex: active,
      selectedIndex: selectedIndex >= 0 ? selectedIndex : null,
      onNavigate: setActive,
      loop: true,
      // Con buscador el foco se queda en el campo de texto y la lista se recorre con las flechas.
      virtual: searchable,
    }),
    useTypeahead(context, {
      listRef: { current: labels },
      activeIndex: active,
      selectedIndex: selectedIndex >= 0 ? selectedIndex : null,
      onMatch: open ? setActive : undefined,
      enabled: !searchable,
    }),
  ]);

  const pick = (o: SelectOption) => {
    onChange(o.value);
    setOpen(false);
    setQ('');
  };

  return (
    <>
      <button
        type="button"
        ref={refs.setReference}
        className={`input select-trigger${open ? ' open' : ''}`}
        disabled={disabled}
        aria-label={`${label}: ${current ? (current.group ? `${current.group} / ${current.label}` : current.label) : placeholder}`}
        {...getReferenceProps()}
      >
        {current?.icon}
        <span className={`select-value${current ? '' : ' empty'}`}>
          {/* Con grupos (espacios), se muestra de donde es: "Clipping / Pagos". */}
          {current ? (current.group ? `${current.group} / ${current.label}` : current.label) : placeholder}
        </span>
        <ChevronDown size={16} className="select-chevron" />
      </button>

      {open && (
        <FloatingPortal>
          <FloatingFocusManager context={context} modal={false} initialFocus={searchable ? searchRef : 0}>
            <div ref={refs.setFloating} style={floatingStyles} className="select-pop" data-popover {...getFloatingProps()}>
              {searchable && (
                <div className="select-search">
                  <Search size={16} />
                  <input
                    ref={searchRef}
                    value={q}
                    onChange={(e) => {
                      setQ(e.target.value);
                      setActive(0);
                    }}
                    placeholder={t('Buscar')}
                    aria-label={t('Buscar en {name}', { name: label })}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && active != null && filtered[active]) {
                        e.preventDefault();
                        pick(filtered[active]);
                      }
                    }}
                  />
                </div>
              )}
              <div className="select-list">
                {filtered.map((o, i) => {
                  const showGroup = !!o.group && o.group !== filtered[i - 1]?.group;
                  const selected = o.value === value;
                  return (
                    <Fragment key={o.value || '__none'}>
                      {showGroup && (
                        <div className="select-group" role="presentation">
                          {o.group}
                        </div>
                      )}
                      <button
                        type="button"
                        role="option"
                        aria-selected={selected}
                        tabIndex={active === i ? 0 : -1}
                        ref={(node) => {
                          listRef.current[i] = node;
                        }}
                        className={`select-opt${active === i ? ' active' : ''}${selected ? ' selected' : ''}`}
                        {...getItemProps({
                          onClick: () => pick(o),
                          onKeyDown: (e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              pick(o);
                            }
                          },
                        })}
                      >
                        {o.icon}
                        <span className="select-label">{o.label}</span>
                        {o.hint && <span className="select-hint">{o.hint}</span>}
                        <Check size={16} className="select-check" />
                      </button>
                    </Fragment>
                  );
                })}
                {filtered.length === 0 && <p className="select-empty">{t('Nada coincide con “{q}”.', { q })}</p>}
              </div>
            </div>
          </FloatingFocusManager>
        </FloatingPortal>
      )}
    </>
  );
}

/** Seleccion multiple: la lista queda abierta y cada opcion se marca o desmarca. */
export function MultiSelect({
  values,
  onChange,
  options,
  placeholder: placeholderProp,
  label,
  empty,
}: {
  values: string[];
  onChange: (values: string[]) => void;
  options: SelectOption[];
  placeholder?: string;
  label: string;
  /** Texto cuando no hay opciones para elegir. */
  empty?: string;
}) {
  const t = useT();
  const placeholder = placeholderProp ?? t('Ninguno');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState<number | null>(null);
  const [q, setQ] = useState('');
  const searchable = options.length > 8;
  const listRef = useRef<(HTMLElement | null)[]>([]);
  const searchRef = useRef<HTMLInputElement>(null);

  const filtered = useMemo(() => {
    const query = norm(q.trim());
    if (!query) return options;
    return options.filter((o) => norm(`${o.label} ${o.group ?? ''} ${o.hint ?? ''}`).includes(query));
  }, [q, options]);
  const chosen = options.filter((o) => values.includes(o.value));

  const { refs, floatingStyles, context } = useFloating({
    open,
    onOpenChange: (next) => {
      setOpen(next);
      if (!next) setQ('');
    },
    placement: 'bottom-start',
    whileElementsMounted: autoUpdate,
    middleware: [
      offset(6),
      flip({ padding: 12 }),
      size({
        padding: 12,
        apply({ rects, availableHeight, elements }) {
          Object.assign(elements.floating.style, {
            width: `${Math.max(rects.reference.width, 260)}px`,
            maxHeight: `${Math.max(160, Math.min(360, availableHeight))}px`,
          });
        },
      }),
    ],
  });

  const { getReferenceProps, getFloatingProps, getItemProps } = useInteractions([
    useClick(context),
    useDismiss(context),
    useRole(context, { role: 'listbox' }),
    useListNavigation(context, {
      listRef,
      activeIndex: active,
      onNavigate: setActive,
      loop: true,
      virtual: searchable,
      disabledIndices: filtered.flatMap((o, i) => (o.disabled ? [i] : [])),
    }),
  ]);

  const toggle = (v: string) => {
    if (options.find((o) => o.value === v)?.disabled) return;
    onChange(values.includes(v) ? values.filter((x) => x !== v) : [...values, v]);
  };

  return (
    <>
      <button
        type="button"
        ref={refs.setReference}
        className={`input select-trigger${open ? ' open' : ''}`}
        aria-label={`${label}: ${chosen.map((c) => c.label).join(', ') || placeholder}`}
        {...getReferenceProps()}
      >
        {chosen.length > 0 && <span className="select-icons">{chosen.slice(0, 3).map((c) => <Fragment key={c.value}>{c.icon}</Fragment>)}</span>}
        <span className={`select-value${chosen.length ? '' : ' empty'}`}>
          {chosen.length ? chosen.map((c) => c.label).join(', ') : placeholder}
        </span>
        <ChevronDown size={16} className="select-chevron" />
      </button>

      {open && (
        <FloatingPortal>
          <FloatingFocusManager context={context} modal={false} initialFocus={searchable ? searchRef : 0}>
            <div
              ref={refs.setFloating}
              style={floatingStyles}
              className="select-pop"
              data-popover
              aria-multiselectable
              {...getFloatingProps()}
            >
              {searchable && (
                <div className="select-search">
                  <Search size={16} />
                  <input
                    ref={searchRef}
                    value={q}
                    onChange={(e) => {
                      setQ(e.target.value);
                      setActive(0);
                    }}
                    placeholder={t('Buscar')}
                    aria-label={t('Buscar en {name}', { name: label })}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && active != null && filtered[active]) {
                        e.preventDefault();
                        toggle(filtered[active].value);
                      }
                    }}
                  />
                </div>
              )}
              <div className="select-list">
                {filtered.map((o, i) => {
                  const showGroup = !!o.group && o.group !== filtered[i - 1]?.group;
                  const selected = values.includes(o.value);
                  return (
                    <Fragment key={o.value}>
                      {showGroup && (
                        <div className="select-group" role="presentation">
                          {o.group}
                        </div>
                      )}
                      <button
                        type="button"
                        role="option"
                        aria-selected={selected}
                        aria-disabled={o.disabled || undefined}
                        tabIndex={active === i ? 0 : -1}
                        ref={(node) => {
                          listRef.current[i] = node;
                        }}
                        className={`select-opt${active === i ? ' active' : ''}${selected ? ' selected' : ''}${o.disabled ? ' disabled' : ''}`}
                        {...getItemProps({
                          onClick: () => toggle(o.value),
                          onKeyDown: (e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              toggle(o.value);
                            }
                          },
                        })}
                      >
                        <span className={`select-box${selected ? ' on' : ''}`} aria-hidden>
                          {selected && <Check size={13} strokeWidth={3} />}
                        </span>
                        {o.icon}
                        <span className="select-label">{o.label}</span>
                        {o.hint && <span className="select-hint">{o.hint}</span>}
                      </button>
                    </Fragment>
                  );
                })}
                {options.length === 0 && <p className="select-empty">{empty ?? t('No hay opciones.')}</p>}
                {options.length > 0 && filtered.length === 0 && <p className="select-empty">{t('Nada coincide con “{q}”.', { q })}</p>}
              </div>
            </div>
          </FloatingFocusManager>
        </FloatingPortal>
      )}
    </>
  );
}
