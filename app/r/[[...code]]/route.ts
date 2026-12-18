import { after } from 'next/server';
import { handle } from '../../../go/core.js';

/*
  Enlaces cortos: go.myappcube.com/{codigo} llega aqui por el rewrite de next.config.mjs.
  La logica vive en go/core.js para poder moverla tal cual a Cloudflare Workers si hace falta.
*/

export const dynamic = 'force-dynamic';

export async function GET(request: Request, ctx: { params: Promise<{ code?: string[] }> }) {
  const { code } = await ctx.params;
  const url = new URL(request.url);
  url.searchParams.set('code', (code ?? []).join('/'));
  return handle(
    new Request(url, { headers: request.headers, method: 'GET' }),
    {
      FIREBASE_PROJECT_ID: process.env.FIREBASE_PROJECT_ID ?? '',
      FIREBASE_API_KEY: process.env.FIREBASE_API_KEY ?? '',
      HOME_URL: process.env.SHORT_HOME_URL,
    },
    (p) => after(() => p),
  );
}
