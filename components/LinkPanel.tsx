'use client';

import { useState } from 'react';
import { Check, Link2, X } from 'lucide-react';
import { useData } from '@/lib/data';
import { sectionIcon } from '@/lib/icons';
import { isPaymentSection, kindOf, relationLabel, REL_KINDS, suggestSection } from '@/lib/links';
import type { RelKind, Relation } from '@/lib/types';
import { hostOf } from '@/lib/util';
import { Favicon } from './Favicon';
import { MultiSelect, Select, type SelectOption } from './Select';
import { useT } from '@/lib/i18n';

/**
 * "Enlazar app": tipo de enlace (pills) -> seccion -> apps de esa seccion.
 * Debajo, los enlaces actuales con su tipo y un boton para quitarlos.
 */
export function LinkPanel({
  selfId,
  selfSectionId,
  spaceId,
  enabled,
  onEnabled,
  relations,
  onChange,
  incomingIds = [],
}: {
  selfId?: string;
  /** Seccion actual del acceso que se edita (para leer la direccion de los pagos). */
  selfSectionId: string;
  /** Espacio del acceso que se edita: sus secciones se sugieren primero. */
  spaceId?: string;
  enabled: boolean;
  onEnabled: (v: boolean) => void;
  relations: Relation[];
  onChange: (r: Relation[]) => void;
  /** Apps que ya enlazan con esta desde su lado (no se pueden volver a elegir aqui). */
  incomingIds?: string[];
}) {
  const data = useData();
  const t = useT();
  const selfIsPayment = isPaymentSection(data.sections.find((s) => s.id === selfSectionId)?.name ?? '');
  // En una app de pagos (Whop), "Pagos" propone las apps que te pagan, no otras apps de pagos.
  const suggest = (k: RelKind) =>
    k === 'pagos' && selfIsPayment
      ? (data.sections.find((s) => s.spaceId === spaceId && !isPaymentSection(s.name))?.id ?? null)
      : suggestSection(k, data.sections, spaceId);
  const [kind, setKind] = useState<RelKind>('pagos');
  const [sectionId, setSectionId] = useState<string>(() => suggest('pagos') ?? data.sections[0]?.id ?? '');

  const spaceOf = (id: string) => data.spaces.find((s) => s.id === id);
  const sectionOf = (id: string) => data.sections.find((s) => s.id === id);

  const sectionOptions: SelectOption[] = data.spaces.flatMap((sp) =>
    data.sections
      .filter((s) => s.spaceId === sp.id)
      .map((s) => {
        const Icon = sectionIcon(s);
        const n = data.links.filter((x) => x.sectionId === s.id && x.id !== selfId).length;
        return {
          value: s.id,
          label: s.name,
          group: sp.name,
          hint: n === 1 ? t('1 app') : t('{n} apps', { n }),
          icon: <Icon size={17} style={{ color: sp.color }} />,
        };
      }),
  );

  const appsHere = data.links.filter((x) => x.sectionId === sectionId && x.id !== selfId);
  const appOptions: SelectOption[] = appsHere.map((x) => ({
    value: x.id,
    label: x.title,
    hint: incomingIds.includes(x.id) ? t('Ya enlaza aquí') : x.account || hostOf(x.url),
    disabled: incomingIds.includes(x.id),
    icon: <Favicon url={x.url} title={x.title} size={20} />,
  }));
  const selectedHere = relations.filter((r) => appsHere.some((x) => x.id === r.to)).map((r) => r.to);

  const pickKind = (k: RelKind) => {
    setKind(k);
    const s = suggest(k);
    if (s) setSectionId(s);
  };

  const setApps = (ids: string[]) => {
    const here = new Set(appsHere.map((x) => x.id));
    const kept = relations.filter((r) => !here.has(r.to) || ids.includes(r.to));
    const added = ids.filter((id) => !relations.some((r) => r.to === id)).map((to) => ({ to, kind }));
    onChange([...kept, ...added]);
  };

  const current = kindOf(kind);

  return (
    <div className={`link-panel span-2${enabled ? ' on' : ''}`}>
      <button
        type="button"
        role="checkbox"
        aria-checked={enabled}
        className="link-toggle"
        onClick={() => onEnabled(!enabled)}
      >
        <span className={`select-box${enabled ? ' on' : ''}`} aria-hidden>
          {enabled && <Check size={13} strokeWidth={3} />}
        </span>
        <Link2 size={17} />
        {t('Enlazar app')}
        {relations.length > 0 && <span className="link-count">{relations.length}</span>}
      </button>

      {enabled && (
        <div className="link-body">
          <div className="pills" role="radiogroup" aria-label={t('Tipo de enlace')}>
            {REL_KINDS.map((k) => (
              <button
                key={k.id}
                type="button"
                role="radio"
                aria-checked={k.id === kind}
                className={`pill${k.id === kind ? ' on' : ''}`}
                onClick={() => pickKind(k.id)}
              >
                <k.icon size={15} />
                {t(k.label)}
              </button>
            ))}
          </div>
          <p className="field-hint">
            {kind === 'pagos' && selfIsPayment
              ? t('Qué apps te pagan aquí: Vyro y Clipea en Whop, ElevenLabs y Kick en Strike.')
              : t(current.hint)}
          </p>

          <div className="form-grid">
            <div className="field">
              <span>{t('Enlazar con')}</span>
              <Select label={t('Enlazar con')} value={sectionId} onChange={setSectionId} options={sectionOptions} />
            </div>
            <div className="field">
              <span>{t('Apps')}</span>
              <MultiSelect
                label={t('Apps')}
                values={selectedHere}
                onChange={setApps}
                options={appOptions}
                placeholder={t('Elegir apps')}
                empty={t('Esta sección no tiene apps todavía.')}
              />
            </div>
          </div>

          {relations.length > 0 && (
            <ul className="rel-list">
              {relations.map((r) => {
                const item = data.links.find((x) => x.id === r.to);
                if (!item) return null;
                const k = kindOf(r.kind);
                const sec = sectionOf(item.sectionId);
                return (
                  <li key={r.to} className="rel-row">
                    <span className="rel-kind">
                      <k.icon size={14} />
                      {relationLabel(r, sectionOf(selfSectionId)?.name ?? '', sec?.name ?? '')}
                    </span>
                    <Favicon url={item.url} title={item.title} size={22} />
                    <span className="rel-title">{item.title}</span>
                    <span className="rel-where">
                      {spaceOf(item.spaceId)?.name} / {sec?.name}
                    </span>
                    <button
                      type="button"
                      className="icon-btn sm"
                      aria-label={t('Quitar enlace con {name}', { name: item.title })}
                      onClick={() => onChange(relations.filter((x) => x.to !== r.to))}
                    >
                      <X size={16} />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
