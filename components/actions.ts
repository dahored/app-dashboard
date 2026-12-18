'use client';

import { useCallback } from 'react';
import { useData } from '@/lib/data';
import type { LinkItem, Section, Space } from '@/lib/types';
import { plural } from '@/lib/util';
import { tr } from '@/lib/tr';
import { useUI } from './ui';

/** Acciones compartidas: abrir varios accesos y borrar con confirmacion. */
export function useActions() {
  const data = useData();
  const ui = useUI();

  const openAll = useCallback(
    (items: LinkItem[]) => {
      if (!items.length) return;
      const opened: string[] = [];
      const blocked: LinkItem[] = [];
      for (const l of items) {
        // Sin "noopener" para poder saber si Chrome la bloqueo (devuelve null);
        // se corta el vinculo con esta pestana justo despues.
        const w = window.open(l.url, '_blank');
        if (w) {
          try {
            w.opener = null;
          } catch {}
          opened.push(l.id);
        } else {
          blocked.push(l);
        }
      }
      if (opened.length) data.touchLinks(opened);
      if (blocked.length) ui.showBlocked(blocked);
      else if (items.length > 1) ui.toast(tr('Se abrieron {n} pestañas.', { n: items.length }));
    },
    [data, ui],
  );

  const removeSpace = useCallback(
    async (s: Space) => {
      const nSec = data.sections.filter((x) => x.spaceId === s.id).length;
      const nLinks = data.links.filter((x) => x.spaceId === s.id).length;
      const ok = await ui.confirm({
        title: tr('Borrar "{name}"', { name: s.name }),
        body:
          nSec || nLinks
            ? tr('Se borra el espacio con {sections} y {links}. No se puede deshacer.', { sections: plural(nSec, 'sección', 'secciones'), links: plural(nLinks, 'acceso', 'accesos') })
            : tr('El espacio está vacío. No se puede deshacer.'),
        action: tr('Borrar espacio'),
      });
      if (ok) await data.deleteSpace(s.id);
      return ok;
    },
    [data, ui],
  );

  const removeSection = useCallback(
    async (s: Section) => {
      const n = data.links.filter((x) => x.sectionId === s.id).length;
      const ok = await ui.confirm({
        title: tr('Borrar "{name}"', { name: s.name }),
        body: n
          ? tr('Se borra la sección con {links}. No se puede deshacer.', { links: plural(n, 'acceso', 'accesos') })
          : tr('La sección está vacía. No se puede deshacer.'),
        action: tr('Borrar sección'),
      });
      if (ok) await data.deleteSection(s.id);
    },
    [data, ui],
  );

  const removeLink = useCallback(
    async (l: LinkItem) => {
      const n = data.links.filter((x) => x.parentId === l.id).length;
      const ok = await ui.confirm({
        title: tr('Borrar "{name}"', { name: l.title }),
        body: n
          ? tr(n === 1 ? 'También se borra {subs}. No se puede deshacer.' : 'También se borran {subs}. No se puede deshacer.', { subs: plural(n, 'subcuenta', 'subcuentas') })
          : tr('Se borra este acceso. No se puede deshacer.'),
        action: tr('Borrar acceso'),
      });
      if (ok) await data.deleteLink(l.id);
    },
    [data, ui],
  );

  return { openAll, removeSpace, removeSection, removeLink };
}
