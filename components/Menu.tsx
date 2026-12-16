'use client';

import { useRef, useState } from 'react';
import {
  autoUpdate,
  flip,
  FloatingFocusManager,
  FloatingPortal,
  offset,
  shift,
  useClick,
  useDismiss,
  useFloating,
  useInteractions,
  useListNavigation,
  useRole,
} from '@floating-ui/react';
import { MoreHorizontal, type LucideIcon } from 'lucide-react';

export type MenuItem = {
  label: string;
  icon: LucideIcon;
  onSelect: () => void;
  danger?: boolean;
  disabled?: boolean;
};

/** Menu de opciones "···" con posicion flotante (Floating UI): se voltea si no cabe abajo. */
export function Menu({ items, label, small }: { items: MenuItem[]; label: string; small?: boolean }) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState<number | null>(null);
  const listRef = useRef<(HTMLElement | null)[]>([]);

  const { refs, floatingStyles, context, placement } = useFloating({
    open,
    onOpenChange: setOpen,
    placement: 'bottom-end',
    whileElementsMounted: autoUpdate,
    middleware: [offset(6), flip({ padding: 12 }), shift({ padding: 12 })],
  });

  const { getReferenceProps, getFloatingProps, getItemProps } = useInteractions([
    useClick(context),
    useDismiss(context),
    useRole(context, { role: 'menu' }),
    useListNavigation(context, {
      listRef,
      activeIndex: active,
      onNavigate: setActive,
      loop: true,
      disabledIndices: items.flatMap((it, i) => (it.disabled ? [i] : [])),
    }),
  ]);

  return (
    <div className={`menu${open ? ' is-open' : ''}`}>
      <button
        type="button"
        ref={refs.setReference}
        className={`icon-btn${small ? ' sm' : ''}`}
        aria-label={label}
        {...getReferenceProps({
          onClick: (e) => {
            e.preventDefault();
            e.stopPropagation();
          },
        })}
      >
        <MoreHorizontal size={18} />
      </button>
      {open && (
        <FloatingPortal>
          <FloatingFocusManager context={context} modal={false} initialFocus={-1}>
            <div
              ref={refs.setFloating}
              style={floatingStyles}
              className="menu-pop"
              data-popover
              data-side={placement.split('-')[0]}
              {...getFloatingProps()}
            >
              {items.map((it, i) => (
                <button
                  key={it.label}
                  type="button"
                  role="menuitem"
                  disabled={it.disabled}
                  tabIndex={active === i ? 0 : -1}
                  ref={(node) => {
                    listRef.current[i] = node;
                  }}
                  className={`menu-item${it.danger ? ' danger' : ''}${active === i ? ' active' : ''}`}
                  {...getItemProps({
                    onClick: (e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      setOpen(false);
                      it.onSelect();
                    },
                  })}
                >
                  <it.icon size={16} />
                  {it.label}
                </button>
              ))}
            </div>
          </FloatingFocusManager>
        </FloatingPortal>
      )}
    </div>
  );
}
