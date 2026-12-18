'use client';

import { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from './auth';
import { createFirestoreBackend, createLocalBackend, type Backend, type Op } from './backend';
import { SPACE_COLORS, type LinkItem, type Section, type Space } from './types';
import { ownRelations } from './links';
import { uid } from './util';

export type LinkInput = Pick<LinkItem, 'spaceId' | 'sectionId' | 'parentId' | 'title' | 'url'> &
  Partial<Pick<LinkItem, 'account' | 'note' | 'tags' | 'relations' | 'favorite' | 'signup' | 'alts'>>;

type Data = {
  ready: boolean;
  failed: string | null;
  spaces: Space[];
  sections: Section[];
  links: LinkItem[];
  createSpace(name: string, color: string, icon: string): Promise<string>;
  updateSpace(id: string, patch: Partial<Pick<Space, 'name' | 'color' | 'icon'>>): Promise<void>;
  deleteSpace(id: string): Promise<void>;
  reorderSpaces(ids: string[]): Promise<void>;
  createSection(spaceId: string, name: string, icon?: string): Promise<string>;
  updateSection(id: string, patch: { name?: string; icon?: string }): Promise<void>;
  deleteSection(id: string): Promise<void>;
  moveSection(id: string, dir: -1 | 1): Promise<void>;
  moveSectionToSpace(id: string, spaceId: string): Promise<void>;
  createLinks(items: LinkInput[]): Promise<void>;
  updateLink(id: string, patch: Partial<Omit<LinkItem, 'id'>>): Promise<void>;
  deleteLink(id: string): Promise<void>;
  reorderLinks(ids: string[]): Promise<void>;
  touchLinks(ids: string[]): Promise<void>;
  seedTemplate(): Promise<void>;
};

const Ctx = createContext<Data | null>(null);
const byOrder = <T extends { order: number }>(a: T, b: T) => a.order - b.order;
const nextOrder = (items: { order: number }[]) => items.reduce((m, i) => Math.max(m, i.order), -1) + 1;

export function DataProvider({ children }: { children: React.ReactNode }) {
  const { config, user } = useAuth();
  const [spaces, setSpaces] = useState<Space[]>([]);
  const [sections, setSections] = useState<Section[]>([]);
  const [links, setLinks] = useState<LinkItem[]>([]);
  const [loaded, setLoaded] = useState({ spaces: false, sections: false, links: false });
  const [failed, setFailed] = useState<string | null>(null);
  const backend = useRef<Backend | null>(null);
  const userId = user?.uid ?? null;

  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    const unsubs: (() => void)[] = [];
    setLoaded({ spaces: false, sections: false, links: false });
    (async () => {
      try {
        const b = config ? await createFirestoreBackend(config, userId) : createLocalBackend();
        if (cancelled) return;
        backend.current = b;
        unsubs.push(
          b.subscribe('spaces', (r) => {
            setSpaces((r as unknown as Space[]).sort(byOrder));
            setLoaded((l) => ({ ...l, spaces: true }));
          }),
          b.subscribe('sections', (r) => {
            setSections((r as unknown as Section[]).sort(byOrder));
            setLoaded((l) => ({ ...l, sections: true }));
          }),
          b.subscribe('links', (r) => {
            setLinks((r as unknown as LinkItem[]).sort(byOrder));
            setLoaded((l) => ({ ...l, links: true }));
          }),
        );
      } catch {
        setFailed('No se pudo conectar con la base de datos.'); // se traduce al mostrarse
      }
    })();
    return () => {
      cancelled = true;
      unsubs.forEach((u) => u());
      backend.current = null;
    };
  }, [config, userId]);

  const value = useMemo<Data>(() => {
    const write = async (ops: Op[]) => {
      if (!backend.current || !ops.length) return;
      // Firestore aplica el cambio en pantalla al instante, pero la promesa espera al servidor.
      // Sin conexion esperaria para siempre: tras 3 s seguimos (se sincroniza al volver la red).
      const saving = backend.current.write(ops).catch(() => {
        setFailed('No se pudo guardar. Revisa las reglas de Firestore y tu conexión.');
      });
      await Promise.race([saving, new Promise((r) => setTimeout(r, 3000))]);
    };
    return {
      ready: loaded.spaces && loaded.sections && loaded.links,
      failed,
      spaces,
      sections,
      links,
      async createSpace(name, color, icon) {
        const id = uid();
        await write([
          { type: 'set', col: 'spaces', id, data: { name, color, icon, order: nextOrder(spaces), createdAt: Date.now() } },
        ]);
        return id;
      },
      updateSpace: (id, patch) => write([{ type: 'update', col: 'spaces', id, data: patch }]),
      deleteSpace: (id) =>
        write([
          ...links.filter((l) => l.spaceId === id).map((l) => ({ type: 'delete' as const, col: 'links' as const, id: l.id })),
          ...sections
            .filter((s) => s.spaceId === id)
            .map((s) => ({ type: 'delete' as const, col: 'sections' as const, id: s.id })),
          { type: 'delete', col: 'spaces', id },
        ]),
      reorderSpaces: (ids) =>
        write(ids.map((id, order) => ({ type: 'update', col: 'spaces', id, data: { order } }))),
      async createSection(spaceId, name, icon) {
        const id = uid();
        const order = nextOrder(sections.filter((s) => s.spaceId === spaceId));
        await write([{ type: 'set', col: 'sections', id, data: { spaceId, name, order, ...(icon ? { icon } : {}) } }]);
        return id;
      },
      updateSection: (id, patch) => write([{ type: 'update', col: 'sections', id, data: patch }]),
      deleteSection: (id) =>
        write([
          ...links.filter((l) => l.sectionId === id).map((l) => ({ type: 'delete' as const, col: 'links' as const, id: l.id })),
          { type: 'delete', col: 'sections', id },
        ]),
      async moveSectionToSpace(id, spaceId) {
        const ops: Op[] = [
          {
            type: 'update',
            col: 'sections',
            id,
            data: { spaceId, order: nextOrder(sections.filter((s) => s.spaceId === spaceId)) },
          },
          // Sus accesos (y subcuentas) se van con ella; los enlaces entre apps no cambian.
          ...links
            .filter((l) => l.sectionId === id)
            .map((l) => ({ type: 'update' as const, col: 'links' as const, id: l.id, data: { spaceId } })),
        ];
        await write(ops);
      },
      async moveSection(id, dir) {
        const me = sections.find((s) => s.id === id);
        if (!me) return;
        const list = sections.filter((s) => s.spaceId === me.spaceId);
        const i = list.findIndex((s) => s.id === id);
        const j = i + dir;
        if (j < 0 || j >= list.length) return;
        [list[i], list[j]] = [list[j], list[i]];
        await write(list.map((s, order) => ({ type: 'update', col: 'sections', id: s.id, data: { order } })));
      },
      async createLinks(items) {
        const base: Record<string, number> = {};
        const ops: Op[] = items.map((it) => {
          const key = `${it.sectionId}:${it.parentId ?? ''}`;
          if (!(key in base)) {
            base[key] = nextOrder(links.filter((l) => l.sectionId === it.sectionId && l.parentId === it.parentId));
          }
          return {
            type: 'set',
            col: 'links',
            id: uid(),
            data: {
              spaceId: it.spaceId,
              sectionId: it.sectionId,
              parentId: it.parentId,
              title: it.title,
              url: it.url,
              alts: it.alts ?? [],
              account: it.account ?? '',
              note: it.note ?? '',
              tags: it.tags ?? [],
              payoutId: null,
              linkedIds: [],
              relations: it.relations ?? [],
              signup: it.signup ?? null,
              favorite: it.favorite ?? false,
              order: base[key]++,
              lastOpenedAt: null,
              createdAt: Date.now(),
            },
          };
        });
        await write(ops);
      },
      updateLink(id, patch) {
        const ops: Op[] = [{ type: 'update', col: 'links', id, data: patch }];
        // Los enlaces viven en la app que los crea; aqui solo se guardan los propios.
        if (patch.relations) {
          const own = patch.relations.filter((r) => r.dir !== 'in').map((r) => ({ to: r.to, kind: r.kind }));
          ops[0] = { type: 'update', col: 'links', id, data: { ...patch, relations: own, payoutId: null, linkedIds: [] } };
        }
        // Si el acceso cambia de seccion, sus subcuentas van con el.
        if (patch.sectionId || patch.spaceId) {
          for (const c of links.filter((l) => l.parentId === id)) {
            ops.push({
              type: 'update',
              col: 'links',
              id: c.id,
              data: { sectionId: patch.sectionId ?? c.sectionId, spaceId: patch.spaceId ?? c.spaceId },
            });
          }
        }
        return write(ops);
      },
      deleteLink: (id) =>
        write([
          ...links.filter((l) => l.parentId === id).map((l) => ({ type: 'delete' as const, col: 'links' as const, id: l.id })),
          ...links
            .filter((l) => l.id !== id && ownRelations(l).some((r) => r.to === id))
            .map((l) => ({
              type: 'update' as const,
              col: 'links' as const,
              id: l.id,
              data: { relations: ownRelations(l).filter((r) => r.to !== id), linkedIds: [], payoutId: null },
            })),
          { type: 'delete', col: 'links', id },
        ]),
      reorderLinks: (ids) =>
        write(ids.map((id, order) => ({ type: 'update', col: 'links', id, data: { order } }))),
      touchLinks: (ids) =>
        write(ids.map((id) => ({ type: 'update', col: 'links', id, data: { lastOpenedAt: Date.now() } }))),
      async seedTemplate() {
        const template: [string, string, string[]][] = [
          ['Clipping', 'scissors', ['Plataformas', 'Pagos', 'Cuentas']],
          ['Streaming', 'radio', ['Plataformas', 'Herramientas']],
          ['Mis proyectos', 'rocket', ['Apps', 'Paneles']],
          ['Finanzas', 'wallet', ['Bancos', 'Pagos']],
        ];
        const ops: Op[] = [];
        template.forEach(([name, icon, secs], i) => {
          const spaceId = uid();
          ops.push({
            type: 'set',
            col: 'spaces',
            id: spaceId,
            data: { name, icon, color: SPACE_COLORS[(i * 2) % SPACE_COLORS.length], order: nextOrder(spaces) + i, createdAt: Date.now() },
          });
          secs.forEach((s, order) =>
            ops.push({ type: 'set', col: 'sections', id: uid(), data: { spaceId, name: s, order } }),
          );
        });
        await write(ops);
      },
    };
  }, [spaces, sections, links, loaded, failed]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useData(): Data {
  const v = useContext(Ctx);
  if (!v) throw new Error('useData fuera de DataProvider');
  return v;
}
