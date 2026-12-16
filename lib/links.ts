import { Briefcase, Link2, Share2, UserRound, Wallet, Wrench, type LucideIcon } from 'lucide-react';
import type { LinkItem, RelKind, Relation } from './types';

/** Tipos de enlace entre apps. `section` sugiere en que seccion buscar al elegir el tipo. */
export const REL_KINDS: { id: RelKind; label: string; icon: LucideIcon; hint: string; section: RegExp }[] = [
  {
    id: 'pagos',
    label: 'Te pagan',
    icon: Wallet,
    hint: 'Dónde recibes el dinero: Clipea en Whop, ElevenLabs en Strike.',
    section: /pago|cobro|banco|finan|billetera|wallet/,
  },
  {
    id: 'redes',
    label: 'Redes',
    icon: Share2,
    hint: 'Dónde publicas: una plataforma de clipping con tu TikTok o YouTube.',
    section: /red|social|cuenta|canal/,
  },
  {
    id: 'cuenta',
    label: 'Inicio de sesión',
    icon: UserRound,
    hint: 'Con qué cuenta entras: Google, Discord, tu correo.',
    section: /cuenta|correo|login|acceso/,
  },
  {
    id: 'herramienta',
    label: 'Herramientas',
    icon: Wrench,
    hint: 'Qué usas para trabajar: CapCut, OBS, ElevenLabs.',
    section: /herramienta|tool|util|app/,
  },
  {
    id: 'trabajo',
    label: 'Campañas',
    icon: Briefcase,
    hint: 'Para quién trabajas o qué campaña sigues.',
    section: /campa|cliente|trabajo|plataforma/,
  },
  { id: 'otro', label: 'Otro', icon: Link2, hint: 'Cualquier otra relación.', section: /$^/ },
];

export const kindOf = (id: string) => REL_KINDS.find((k) => k.id === id) ?? REL_KINDS[REL_KINDS.length - 1];

const norm = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '');

/** Enlaces guardados en el propio acceso, incluidos los formatos anteriores (payoutId, linkedIds). */
export function ownRelations(l: LinkItem): Relation[] {
  const out = new Map<string, Relation>();
  for (const id of [...(l.payoutId ? [l.payoutId] : []), ...(l.linkedIds ?? [])]) out.set(id, { to: id, kind: 'pagos' });
  for (const r of l.relations ?? []) out.set(r.to, r);
  out.delete(l.id);
  return [...out.values()];
}

/**
 * Enlaces de `id` en las dos direcciones: si Clipea se enlaza con Whop, Whop tambien muestra a Clipea.
 * Si ambos lados lo guardan, manda el del propio acceso.
 */
export function relationsOf(id: string, links: LinkItem[]): Relation[] {
  const me = links.find((x) => x.id === id);
  const out = new Map<string, Relation>();
  for (const x of links) {
    if (x.id === id) continue;
    const r = ownRelations(x).find((rel) => rel.to === id);
    if (r) out.set(x.id, { to: x.id, kind: r.kind });
  }
  for (const r of me ? ownRelations(me) : []) out.set(r.to, r);
  return [...out.values()].filter((r) => links.some((x) => x.id === r.to));
}

/**
 * Seccion sugerida para un tipo de enlace segun su nombre. Gana la del mismo espacio
 * y, entre ellas, la que coincide con la palabra mas especifica (Pagos antes que Bancos).
 */
export function suggestSection(
  kind: RelKind,
  sections: { id: string; name: string; spaceId: string }[],
  spaceId?: string,
): string | null {
  const words = kindOf(kind).section.source.split('|');
  const rank = (name: string) => {
    const i = words.findIndex((w) => new RegExp(w).test(norm(name)));
    return i < 0 ? Infinity : i;
  };
  const best = sections
    .map((s) => ({ s, r: rank(s.name) + (s.spaceId === spaceId ? 0 : 100) }))
    .filter((x) => Number.isFinite(x.r))
    .sort((a, b) => a.r - b.r)[0];
  return best?.s.id ?? null;
}
