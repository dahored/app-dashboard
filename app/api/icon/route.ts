import type { NextRequest } from 'next/server';
import { localityOfHost } from '@/lib/util';

/*
  Logo de un sitio, sacado del propio sitio:
  1. Lee el HTML de la pagina y busca <link rel="icon">, "apple-touch-icon", etc.
  2. Prueba /favicon.ico.
  3. Si es un subdominio (app.vyro.com), repite con el dominio raiz (vyro.com).
  4. Como ultimo recurso, los servicios de Google y DuckDuckGo.
  Solo devuelve imagenes; si no encuentra nada responde 404 y la app muestra la inicial.
*/

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type Icon = { body: Uint8Array; type: string };

const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';
const MAX_BYTES = 1_500_000;
const DAY = 24 * 60 * 60 * 1000;

const cache = new Map<string, { icon: Icon | null; at: number }>();

async function get(url: string, accept: string, ms = 5000): Promise<Response | null> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), ms);
  try {
    return await fetch(url, {
      headers: { 'user-agent': UA, accept, 'accept-language': 'es,en;q=0.8' },
      redirect: 'follow',
      signal: ctrl.signal,
      cache: 'no-store',
    });
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/** Tipo real de la imagen segun sus primeros bytes (no confiamos en el content-type). */
function sniff(b: Uint8Array): string | null {
  if (b.length < 4) return null;
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return 'image/png';
  if (b[0] === 0x00 && b[1] === 0x00 && (b[2] === 0x01 || b[2] === 0x02) && b[3] === 0x00) return 'image/x-icon';
  if (b[0] === 0xff && b[1] === 0xd8) return 'image/jpeg';
  if (b[0] === 0x47 && b[1] === 0x49 && b[2] === 0x46) return 'image/gif';
  if (b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46) return 'image/webp';
  const head = new TextDecoder().decode(b.slice(0, 512)).trimStart().toLowerCase();
  if (head.startsWith('<svg') || (head.startsWith('<?xml') && head.includes('<svg'))) return 'image/svg+xml';
  return null;
}

async function fetchIcon(url: string): Promise<Icon | null> {
  const res = await get(url, 'image/avif,image/webp,image/png,image/svg+xml,image/*;q=0.8,*/*;q=0.5');
  if (!res || !res.ok) return null;
  const buf = new Uint8Array(await res.arrayBuffer());
  if (!buf.length || buf.length > MAX_BYTES) return null;
  const type = sniff(buf);
  return type ? { body: buf, type } : null;
}

function attr(tag: string, name: string): string | null {
  const m = tag.match(new RegExp(`\\b${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i'));
  if (!m) return null;
  return (m[1] ?? m[2] ?? m[3] ?? '').replace(/&amp;/g, '&').trim();
}

/** Iconos declarados en el HTML, del mas conveniente al menos. */
function iconLinks(html: string, base: string): string[] {
  const found: { href: string; score: number }[] = [];
  for (const m of html.slice(0, 300_000).matchAll(/<link\b[^>]*>/gi)) {
    const tag = m[0];
    const rel = (attr(tag, 'rel') ?? '').toLowerCase();
    if (!rel.includes('icon') || rel.includes('mask-icon')) continue;
    const href = attr(tag, 'href');
    if (!href || href.startsWith('data:')) continue;
    let abs: string;
    try {
      abs = new URL(href, base).href;
    } catch {
      continue;
    }
    const sizes = (attr(tag, 'sizes') ?? '').split(/\s+/).map((s) => parseInt(s, 10)).filter(Number.isFinite);
    const n = sizes.length ? Math.max(...sizes) : rel.includes('apple') ? 180 : 32;
    const svg = /svg/i.test(attr(tag, 'type') ?? '') || /\.svg(\?|#|$)/i.test(abs);
    // Se prefieren tamanos cercanos a 128 px; un SVG escala a cualquier tamano.
    const score = svg ? 900 : n >= 48 && n <= 256 ? 1000 - Math.abs(n - 128) : n;
    found.push({ href: abs, score });
  }
  return found.sort((a, b) => b.score - a.score).map((f) => f.href);
}

async function fromSite(origin: string): Promise<Icon | null> {
  const page = await get(`${origin}/`, 'text/html,application/xhtml+xml');
  if (page?.ok && (page.headers.get('content-type') ?? '').includes('html')) {
    const html = await page.text();
    for (const href of iconLinks(html, page.url || origin).slice(0, 4)) {
      const icon = await fetchIcon(href);
      if (icon) return icon;
    }
  }
  return fetchIcon(`${origin}/favicon.ico`);
}

async function resolve(target: URL): Promise<Icon | null> {
  const host = target.hostname;
  const icon = await fromSite(target.origin);
  if (icon) return icon;

  const labels = host.split('.');
  const isIp = /^[\d.]+$/.test(host) || host.includes(':');
  if (!isIp && labels.length > 2) {
    const root = labels.slice(-2).join('.');
    const rootIcon = await fromSite(`${target.protocol}//${root}`);
    if (rootIcon) return rootIcon;
  }

  if (isIp || !host.includes('.')) return null;
  return (
    (await fetchIcon(`https://www.google.com/s2/favicons?sz=128&domain=${encodeURIComponent(host)}`)) ??
    (await fetchIcon(`https://icons.duckduckgo.com/ip3/${encodeURIComponent(host)}.ico`))
  );
}

export async function GET(req: NextRequest) {
  const raw = req.nextUrl.searchParams.get('u') ?? '';
  let target: URL;
  try {
    target = new URL(raw);
  } catch {
    return new Response('URL no valida', { status: 400 });
  }
  if (target.protocol !== 'http:' && target.protocol !== 'https:') {
    return new Response('URL no valida', { status: 400 });
  }

  // Publicado en internet (Vercel) no hay red local que leer: asi nadie usa esta ruta para
  // asomarse a direcciones internas del servidor. Tus apps locales muestran su inicial.
  if (process.env.VERCEL && localityOfHost(target.hostname)) {
    return new Response(null, { status: 404, headers: { 'cache-control': 'public, max-age=86400' } });
  }

  // Dentro de Docker, "localhost" es el contenedor; los servicios del computador estan en host.docker.internal.
  if (process.env.IN_DOCKER && /^(localhost|127\.0\.0\.1|\[::1\]|0\.0\.0\.0)$/.test(target.hostname)) {
    target.hostname = 'host.docker.internal';
  }

  const key = target.origin;
  const hit = cache.get(key);
  const fresh = hit && Date.now() - hit.at < (hit.icon ? 7 * DAY : DAY / 24);
  const icon = fresh ? hit.icon : await resolve(target);
  if (!fresh) cache.set(key, { icon, at: Date.now() });

  if (!icon) {
    return new Response(null, { status: 404, headers: { 'cache-control': 'public, max-age=3600' } });
  }
  return new Response(icon.body as unknown as BodyInit, {
    headers: {
      'content-type': icon.type,
      'cache-control': 'public, max-age=604800',
      'x-content-type-options': 'nosniff',
      // Un SVG abierto directamente no puede ejecutar scripts.
      'content-security-policy': "default-src 'none'; style-src 'unsafe-inline'",
    },
  });
}
