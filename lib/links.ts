import type { LinkItem } from './types';

/** Enlaces guardados en el propio acceso (incluye el antiguo campo payoutId). */
export function ownLinked(l: LinkItem): string[] {
  return [...new Set([...(l.linkedIds ?? []), ...(l.payoutId ? [l.payoutId] : [])])];
}

/**
 * Accesos enlazados con `id`, en las dos direcciones: si Clipea se enlaza con Whop,
 * Whop tambien muestra a Clipea.
 */
export function relatedIds(id: string, links: LinkItem[]): string[] {
  const me = links.find((x) => x.id === id);
  const set = new Set(me ? ownLinked(me) : []);
  for (const x of links) if (x.id !== id && ownLinked(x).includes(id)) set.add(x.id);
  set.delete(id);
  return [...set].filter((i) => links.some((x) => x.id === i));
}

/** Una seccion es "de pagos" segun su nombre (Pagos, Cobros, Bancos, Finanzas, Billeteras...). */
export function isPaymentSectionName(name: string): boolean {
  return /pago|cobro|banco|finan|dinero|billetera|wallet|payment/i.test(
    name.normalize('NFD').replace(/[̀-ͯ]/g, ''),
  );
}
