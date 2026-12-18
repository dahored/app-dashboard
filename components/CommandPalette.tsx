'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Search } from 'lucide-react';
import { useData } from '@/lib/data';
import { useT } from '@/lib/i18n';
import { SpaceIcon } from '@/lib/icons';
import { hostOf, placeOf, PLACE_LABEL } from '@/lib/util';
import { Favicon } from './Favicon';
import { useUI } from './ui';

type Result =
  | { kind: 'link'; id: string; title: string; sub: string; url: string }
  | { kind: 'space'; id: string; title: string; sub: string; color: string; icon?: string };

const norm = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '');

export function CommandPalette() {
  const { setPaletteOpen } = useUI();
  const data = useData();
  const router = useRouter();
  const [q, setQ] = useState('');
  const t = useT();
  const [active, setActive] = useState(0);
  const list = useRef<HTMLDivElement>(null);
  const close = () => setPaletteOpen(false);

  const results = useMemo<Result[]>(() => {
    const query = norm(q.trim());
    const spaceName = (id: string) => data.spaces.find((s) => s.id === id)?.name ?? '';
    const sectionName = (id: string) => data.sections.find((s) => s.id === id)?.name ?? '';
    const links: Result[] = data.links
      .filter((l) => !query || norm([l.title, l.url, ...(l.alts ?? []), l.account, l.tags.join(' '), l.note, l.signup?.id ?? '', [l.url, ...(l.alts ?? [])].map((u) => `${PLACE_LABEL[placeOf(u)]} ${t(PLACE_LABEL[placeOf(u)])}`).join(' ')].join(' ')).includes(query))
      .sort((a, b) => (b.lastOpenedAt ?? 0) - (a.lastOpenedAt ?? 0))
      .slice(0, 30)
      .map((l) => ({
        kind: 'link',
        id: l.id,
        title: l.title,
        url: l.url,
        sub: t('{who}, en {space} / {section}', { who: l.account || hostOf(l.url), space: spaceName(l.spaceId), section: sectionName(l.sectionId) }),
      }));
    const spaces: Result[] = data.spaces
      .filter((s) => !query || norm(s.name).includes(query))
      .map((s) => ({ kind: 'space', id: s.id, title: s.name, sub: t('Espacio'), color: s.color, icon: s.icon }));
    return query ? [...links, ...spaces] : [...spaces, ...links];
  }, [q, data.links, data.spaces, data.sections, t]);

  useEffect(() => setActive(0), [q]);
  useEffect(() => {
    list.current?.querySelector('[data-active="true"]')?.scrollIntoView({ block: 'nearest' });
  }, [active]);

  const run = (r: Result | undefined) => {
    if (!r) return;
    close();
    if (r.kind === 'space') router.push(`/spaces/${r.id}`);
    else {
      window.open(r.url, '_blank', 'noopener,noreferrer');
      data.touchLinks([r.id]);
    }
  };

  return (
    <div className="overlay top" onMouseDown={(e) => e.target === e.currentTarget && close()}>
      <div className="palette" role="dialog" aria-modal="true" aria-label={t('Buscar')}>
        <div className="palette-input">
          <Search size={18} />
          <input
            autoFocus
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={t('Buscar accesos, cuentas o espacios')}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') {
                e.preventDefault();
                setActive((a) => Math.min(a + 1, results.length - 1));
              } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setActive((a) => Math.max(a - 1, 0));
              } else if (e.key === 'Enter') {
                e.preventDefault();
                run(results[active]);
              } else if (e.key === 'Escape') close();
            }}
          />
          <kbd>Esc</kbd>
        </div>
        <div className="palette-list" ref={list}>
          {results.length === 0 && <p className="palette-empty">{t('Sin resultados para “{q}”.', { q })}</p>}
          {results.map((r, i) => (
            <button
              key={`${r.kind}-${r.id}`}
              type="button"
              className="palette-row"
              data-active={i === active}
              onMouseMove={() => setActive(i)}
              onClick={() => run(r)}
            >
              {r.kind === 'link' ? (
                <Favicon url={r.url} title={r.title} size={22} />
              ) : (
                <span className="palette-icon" style={{ color: r.color }}>
                  <SpaceIcon icon={r.icon} size={18} />
                </span>
              )}
              <span className="palette-title">{r.title}</span>
              <span className="palette-sub">{r.sub}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
