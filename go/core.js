// Redireccion de los enlaces cortos de Cubby (go.myappcube.com/{codigo}).
// Codigo sin dependencias: corre igual en Vercel (api/go.js) y en Cloudflare Workers (worker.js).
// Lee el enlace en Firestore con la API REST y la clave publica de Firebase: las reglas
// solo dejan leer los enlaces publicos y solo dejan sumar 1 a las visitas.

const CODE_RE = /^[a-zA-Z0-9_-]{2,40}$/;

function docUrl(env, path) {
  return `https://firestore.googleapis.com/v1/projects/${env.FIREBASE_PROJECT_ID}/databases/(default)/documents/${path}?key=${env.FIREBASE_API_KEY}`;
}

async function readLink(env, code) {
  const res = await fetch(docUrl(env, `short/${code}`), { headers: { accept: 'application/json' } });
  // 403: es privado (las reglas no lo dejan leer). 404: no existe.
  if (!res.ok) return null;
  const f = (await res.json()).fields ?? {};
  const target = f.target?.stringValue;
  if (!f.public?.booleanValue || !target || !/^https?:\/\//i.test(target)) return null;
  return { target };
}

async function countVisit(env, code) {
  const name = `projects/${env.FIREBASE_PROJECT_ID}/databases/(default)/documents/short/${code}`;
  await fetch(
    `https://firestore.googleapis.com/v1/projects/${env.FIREBASE_PROJECT_ID}/databases/(default)/documents:commit?key=${env.FIREBASE_API_KEY}`,
    {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        writes: [
          {
            transform: {
              document: name,
              fieldTransforms: [
                { fieldPath: 'clicks', increment: { integerValue: '1' } },
                { fieldPath: 'lastClickAt', setToServerValue: 'REQUEST_TIME' },
              ],
            },
            currentDocument: { exists: true },
          },
        ],
      }),
    },
  ).catch(() => {});
}

const TEXT = {
  en: {
    lang: 'en',
    title: 'Link not available',
    h1: 'This link is not available',
    p: 'It may have been paused or deleted. If someone shared it with you, ask for a new one.',
  },
  es: {
    lang: 'es',
    title: 'Enlace no disponible',
    h1: 'Este enlace no está disponible',
    p: 'Puede que lo hayan pausado o borrado. Si te lo compartieron, pide uno nuevo.',
  },
};

/** Pagina de "no disponible" en ingles, o en espanol si el navegador de quien abre lo prefiere. */
function unavailable(request) {
  const pref = (request.headers.get('accept-language') || '').toLowerCase();
  const t = /^es\b/.test(pref.trim()) ? TEXT.es : TEXT.en;
  return `<!doctype html>
<html lang="${t.lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex"><title>${t.title}</title>
<style>
  :root{color-scheme:light dark}
  body{margin:0;min-height:100vh;display:grid;place-items:center;font:16px/1.5 system-ui,-apple-system,"Segoe UI",sans-serif;background:#f2f3f6;color:#15171c}
  main{max-width:360px;padding:32px;text-align:center}
  h1{margin:0 0 8px;font-size:22px;letter-spacing:-.01em}
  p{margin:0;color:#6b7080}
  svg{margin-bottom:18px}
  @media (prefers-color-scheme:dark){body{background:#000;color:#f2f3f6}p{color:#9ba0ad}}
</style></head>
<body><main>
<svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 17H7A5 5 0 0 1 7 7h2"/><path d="M15 7h2a5 5 0 0 1 4 8"/><line x1="8" y1="12" x2="12" y2="12"/><line x1="2" y1="2" x2="22" y2="22"/></svg>
<h1>${t.h1}</h1>
<p>${t.p}</p>
</main></body></html>`;
}

/**
 * @param {Request} request
 * @param {{FIREBASE_PROJECT_ID: string, FIREBASE_API_KEY: string, HOME_URL?: string}} env
 * @param {(p: Promise<unknown>) => void} waitUntil  Para contar la visita sin hacer esperar a nadie.
 */
export async function handle(request, env, waitUntil) {
  const url = new URL(request.url);
  // En Vercel el codigo llega como ?code= (por el rewrite); en Cloudflare, en la ruta.
  const code = (url.searchParams.get('code') ?? decodeURIComponent(url.pathname)).replace(/^\/+|\/+$/g, '');
  const noStore = { 'cache-control': 'no-store' };

  if (!code) {
    return new Response(null, { status: 302, headers: { location: env.HOME_URL || 'https://www.myappcube.com', ...noStore } });
  }
  if (code === 'robots.txt') {
    return new Response('User-agent: *\nDisallow: /\n', { headers: { 'content-type': 'text/plain' } });
  }

  const link = CODE_RE.test(code) ? await readLink(env, code).catch(() => null) : null;
  if (!link) {
    return new Response(unavailable(request), { status: 404, headers: { 'content-type': 'text/html; charset=utf-8', ...noStore } });
  }

  // Los robots que leen el enlace para mostrar la vista previa (WhatsApp, X...) no cuentan como visita.
  const ua = request.headers.get('user-agent') || '';
  if (request.method === 'GET' && !/bot|crawl|spider|preview|facebookexternalhit|whatsapp|slack|discord|telegram/i.test(ua)) {
    waitUntil(countVisit(env, code));
  }
  // 302 y sin cache: si cambias el destino, el cambio vale al instante, tambien para el QR impreso.
  return new Response(null, { status: 302, headers: { location: link.target, ...noStore } });
}
