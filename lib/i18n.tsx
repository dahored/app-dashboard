'use client';

import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { currentLang, LANG_COOKIE, setCurrentLang, tr, translate, type Lang, type Vars } from './tr';

export { tr, currentLang, type Lang };

type Ctx = { lang: Lang; setLang: (l: Lang) => void };
const LangCtx = createContext<Ctx>({ lang: 'es', setLang: () => {} });

/**
 * El idioma llega desde el servidor (cookie o idioma del navegador), asi el HTML ya sale
 * en el idioma correcto y no hay parpadeo ni diferencias al hidratar.
 */
export function I18nProvider({ initial, children }: { initial: Lang; children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>(initial);
  // Para las utilidades que traducen fuera de componentes (tr).
  setCurrentLang(lang);

  const setLang = useCallback((l: Lang) => {
    setCurrentLang(l);
    document.documentElement.lang = l;
    document.cookie = `${LANG_COOKIE}=${l}; path=/; max-age=31536000; samesite=lax`;
    setLangState(l);
  }, []);

  const value = useMemo(() => ({ lang, setLang }), [lang, setLang]);
  // Cada componente con texto usa useT(), asi se vuelve a dibujar al cambiar de idioma.
  return <LangCtx.Provider value={value}>{children}</LangCtx.Provider>;
}

export function useLang(): Ctx {
  return useContext(LangCtx);
}

/** Traductor para componentes: usa el idioma del contexto y se redibuja al cambiarlo. */
export function useT(): (text: string, vars?: Vars) => string {
  const { lang } = useContext(LangCtx);
  return useCallback((text: string, vars?: Vars) => translate(lang, text, vars), [lang]);
}
