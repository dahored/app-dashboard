// Version para Cloudflare Workers, por si algun dia mueves los enlaces cortos alli.
// En Vercel no hace falta: la app los sirve en app/r/ con este mismo core.js.
// Variables: FIREBASE_PROJECT_ID, FIREBASE_API_KEY y opcional HOME_URL.
import { handle } from './core.js';

export default {
  fetch(request, env, ctx) {
    return handle(request, env, (p) => ctx.waitUntil(p));
  },
};
