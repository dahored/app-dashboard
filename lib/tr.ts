import { EN } from './i18n-en';

/*
  Traduccion sin React (sirve tambien en utilidades). El texto se escribe en espanol en el
  codigo y esa frase es la clave del diccionario en ingles (i18n-en.ts).
  Variables entre llaves: tr('Borrar "{name}"', { name }).
*/

export type Lang = 'es' | 'en';
export type Vars = Record<string, string | number>;

let current: Lang = 'es';

export function setCurrentLang(l: Lang) {
  current = l;
}

export function currentLang(): Lang {
  return current;
}

export function tr(text: string, vars?: Vars): string {
  return translate(current, text, vars);
}

export function translate(lang: Lang, text: string, vars?: Vars): string {
  let out = lang === 'en' ? (EN[text] ?? text) : text;
  if (process.env.NODE_ENV !== 'production' && lang === 'en' && !(text in EN)) {
    console.warn(`[i18n] Falta traduccion: ${text}`);
  }
  if (vars) for (const [k, v] of Object.entries(vars)) out = out.replaceAll(`{${k}}`, String(v));
  return out;
}

export const LANG_COOKIE = 'cubby-lang';

/** Idioma inicial: el que elegiste (cookie) o, si no, el del navegador. */
export function pickLang(cookie: string | undefined, acceptLanguage: string | null | undefined): Lang {
  if (cookie === 'es' || cookie === 'en') return cookie;
  return (acceptLanguage ?? '').trim().toLowerCase().startsWith('es') ? 'es' : 'en';
}
