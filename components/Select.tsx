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
import { Check, ChevronDown, Search } from 'lucide-react';

export type SelectOption = {
  value: string;
  label: string;
  /** Encabezado bajo el que se agrupa (las opciones deben venir ordenadas por grupo). */
  group?: string;
  icon?: React.ReactNode;
  /** Texto secundario a la derecha, por ejemplo el dominio. */
  hint?: string;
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
  placeholder = 'Elegir',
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
        aria-label={`${label}: ${current?.label ?? placeholder}`}
        {...getReferenceProps()}
      >
        {current?.icon}
        <span className={`select-value${current ? '' : ' empty'}`}>{current?.label ?? placeholder}</span>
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
                    placeholder="Buscar"
                    aria-label={`Buscar en ${label}`}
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
                {filtered.length === 0 && <p className="select-empty">Nada coincide con “{q}”.</p>}
              </div>
            </div>
          </FloatingFocusManager>
        </FloatingPortal>
      )}
    </>
  );
}
