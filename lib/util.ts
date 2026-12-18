import { tr } from './tr';

export function uid(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID().replace(/-/g, '').slice(0, 20);
  }
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

/** Donde vive un enlace: en este equipo, en la red de la casa o en internet. */
export type Locality = 'device' | 'lan' | null;

export function localityOfHost(hostname: string): Locality {
  const h = hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (h === 'localhost' || h.endsWith('.localhost') || h === '::1' || /^127\./.test(h) || h === '0.0.0.0') {
    return 'device';
  }
  if (
    /^10\./.test(h) ||
    /^192\.168\./.test(h) ||
    /^172\.(1[6-9]|2\d|3[01])\./.test(h) ||
    /^169\.254\./.test(h) ||
    /\.(local|lan|home|internal|home\.arpa)$/.test(h) ||
    h === 'host.docker.internal' ||
    !h.includes('.')
  ) {
    return 'lan';
  }
  return null;
}

export function localityOf(url: string): Locality {
  try {
    return localityOfHost(new URL(url).hostname);
  } catch {
    return null;
  }
}

/** Lugar de una direccion, para etiquetarla: este equipo, la red de la casa o internet. */
export type Place = 'device' | 'lan' | 'remote';

export function placeOf(url: string): Place {
  return localityOf(url) ?? 'remote';
}

export const PLACE_LABEL: Record<Place, string> = { device: 'Local', lan: 'Red local', remote: 'Remoto' };
export const PLACE_HINT: Record<Place, string> = {
  device: 'Corre en este computador',
  lan: 'Está en tu red local',
  remote: 'Está en internet',
};

/** Texto corto de una direccion: en este equipo basta el puerto. */
export function shortAddress(url: string): string {
  return localityOf(url) === 'device' ? hostOf(url).replace(/^[^:]+/, '') || 'localhost' : hostOf(url);
}

/** Agrega el protocolo si falta: http:// para enlaces locales, https:// para el resto. */
export function normalizeUrl(raw: string): string {
  const v = raw.trim();
  if (!v) return '';
  if (/^[a-z][a-z0-9+.-]*:\/\//i.test(v)) return v;
  const host = v.split(/[/:?#]/)[0];
  return `${localityOfHost(host) ? 'http' : 'https'}://${v}`;
}

export function isValidUrl(raw: string): boolean {
  const v = raw.trim();
  try {
    const u = new URL(normalizeUrl(v));
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return false;
    const loc = localityOfHost(u.hostname);
    if (u.hostname.includes('.') || loc === 'device') return true;
    // Un nombre sin punto (dahoserver) solo vale con puerto o con http:// escrito, para no aceptar errores como "whop".
    return loc === 'lan' && (!!u.port || /^https?:\/\//i.test(v));
  } catch {
    return false;
  }
}

/** Dominio para mostrar; en enlaces locales incluye el puerto (localhost:40004). */
export function hostOf(url: string): string {
  try {
    const u = new URL(url);
    return localityOfHost(u.hostname) ? u.host : u.hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

export function titleFromUrl(url: string): string {
  try {
    const u = new URL(url);
    const isIp = /^[\d.]+$/.test(u.hostname);
    if (localityOf(url) === 'device') return `Local ${u.port}`.trim();
    if (localityOf(url) === 'lan' && isIp) return `Red local ${u.port}`.trim();
  } catch {}
  const host = hostOf(url).split(':')[0];
  const parts = host.split('.');
  const main = parts.length > 1 ? parts[parts.length - 2] : parts[0];
  return main.charAt(0).toUpperCase() + main.slice(1);
}

export function faviconOf(url: string): string {
  // Lo resuelve el servidor del dashboard leyendo el propio sitio (app/api/icon).
  return `/api/icon?u=${encodeURIComponent(url)}`;
}

/** "3 accesos" en el idioma actual: las dos formas se traducen con el diccionario. */
export function plural(n: number, one: string, many: string): string {
  return `${n} ${tr(n === 1 ? one : many)}`;
}
