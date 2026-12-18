'use client';

import { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from './auth';

/** Estilo del QR. Se guarda con el enlace para poder descargarlo igual despues. */
export type QrStyle = {
  dots: 'square' | 'rounded' | 'dots' | 'classy-rounded' | 'extra-rounded';
  corners: 'square' | 'extra-rounded' | 'dot';
  color: string;
  /** Segundo color: si existe, los puntos llevan degradado. */
  color2: string | null;
  bg: 'white' | 'transparent';
  logo: 'none' | 'site' | 'cubby' | 'custom';
  /** Logo subido por ti (PNG pequeno en data URL), cuando logo = 'custom'. */
  logoData?: string | null;
};

export type ShortLink = {
  /** El codigo es el id: go.myappcube.com/{code}. No cambia nunca, por eso el QR tampoco. */
  code: string;
  uid: string;
  title: string;
  /** A donde redirige. Se puede cambiar cuando quieras. */
  target: string;
  /** Privado: el enlace y su QR no redirigen; muestran "no disponible". */
  public: boolean;
  clicks: number;
  createdAt: number;
  updatedAt: number;
  qr: QrStyle;
};

export const DEFAULT_QR: QrStyle = {
  dots: 'rounded',
  corners: 'extra-rounded',
  color: '#111318',
  color2: null,
  bg: 'white',
  logo: 'site',
};

/** Rutas que usa el servicio y no pueden ser codigos. */
const RESERVED = new Set(['api', 'favicon.ico', 'robots.txt', 'index', 'admin', 'app', 'www']);

export const CODE_RE = /^[a-zA-Z0-9_-]{2,40}$/;

export function codeProblem(code: string, taken: (c: string) => boolean): string | null {
  if (!code) return 'Escribe un código.';
  if (!CODE_RE.test(code)) return 'Solo letras, números, - y _ (de 2 a 40).';
  if (RESERVED.has(code.toLowerCase())) return 'Ese código está reservado.';
  if (taken(code)) return 'Ya tienes un enlace con ese código.';
  return null;
}

/** Codigo corto al azar, sin letras que se confunden (0/O, 1/l). */
export function randomCode(len = 6): string {
  const abc = 'abcdefghijkmnpqrstuvwxyz23456789';
  const buf = new Uint32Array(len);
  crypto.getRandomValues(buf);
  return Array.from(buf, (n) => abc[n % abc.length]).join('');
}

type ShortInput = Pick<ShortLink, 'code' | 'title' | 'target' | 'public' | 'qr'>;

type ShortData = {
  ready: boolean;
  items: ShortLink[];
  base: string;
  /** null si salio bien; si no, el motivo (por ejemplo, el codigo ya existe). */
  create(input: ShortInput): Promise<string | null>;
  update(code: string, patch: Partial<Pick<ShortLink, 'title' | 'target' | 'public' | 'qr'>>): Promise<void>;
  remove(code: string): Promise<void>;
};

const Ctx = createContext<ShortData | null>(null);

const settle = (p: Promise<unknown>) =>
  Promise.race([p.catch(() => {}), new Promise((r) => setTimeout(r, 3000))]);
const LOCAL_KEY = 'app-dashboard:short';

/**
 * Enlaces cortos. Viven fuera de users/{uid} (en short/{codigo}) para que el servicio
 * de redireccion pueda leer los publicos sin iniciar sesion.
 */
export function ShortProvider({ children }: { children: React.ReactNode }) {
  const { config, user, shortBase, canShorten } = useAuth();
  const [items, setItems] = useState<ShortLink[]>([]);
  const [ready, setReady] = useState(false);
  const api = useRef<Omit<ShortData, 'ready' | 'items' | 'base'> | null>(null);
  // Solo los administradores de enlaces cargan la lista; los demas no la ven.
  const uid = canShorten ? (user?.uid ?? null) : null;

  useEffect(() => {
    if (!uid) return;
    let unsub = () => {};
    let cancelled = false;
    const sort = (xs: ShortLink[]) => xs.sort((a, b) => b.createdAt - a.createdAt);

    if (!config) {
      // Modo local: sirve para probar; los enlaces no funcionan fuera de este navegador.
      const read = (): Record<string, ShortLink> => {
        try {
          return JSON.parse(localStorage.getItem(LOCAL_KEY) || '{}');
        } catch {
          return {};
        }
      };
      const save = (all: Record<string, ShortLink>) => {
        try {
          localStorage.setItem(LOCAL_KEY, JSON.stringify(all));
        } catch {}
        setItems(sort(Object.values(all)));
      };
      setItems(sort(Object.values(read())));
      setReady(true);
      api.current = {
        async create(input) {
          const all = read();
          if (all[input.code]) return 'Ese código ya está en uso.';
          const now = Date.now();
          all[input.code] = { ...input, uid, clicks: 0, createdAt: now, updatedAt: now };
          save(all);
          return null;
        },
        async update(code, patch) {
          const all = read();
          if (all[code]) all[code] = { ...all[code], ...patch, updatedAt: Date.now() };
          save(all);
        },
        async remove(code) {
          const all = read();
          delete all[code];
          save(all);
        },
      };
      return;
    }

    (async () => {
      const [{ getDb }, fs] = await Promise.all([import('./firebase'), import('firebase/firestore')]);
      if (cancelled) return;
      const db = getDb(config);
      const ref = (code: string) => fs.doc(db, 'short', code);
      unsub = fs.onSnapshot(
        fs.query(fs.collection(db, 'short'), fs.where('uid', '==', uid)),
        (snap) => {
          setItems(sort(snap.docs.map((d) => ({ ...(d.data() as ShortLink), code: d.id }))));
          setReady(true);
        },
        () => setReady(true),
      );
      api.current = {
        async create(input) {
          const now = Date.now();
          try {
            // Transaccion: si el codigo ya existe (tuyo o de otra persona) no se pisa.
            await fs.runTransaction(db, async (tx) => {
              const cur = await tx.get(ref(input.code)).catch(() => null);
              if (cur === null || cur.exists()) throw new Error('taken');
              tx.set(ref(input.code), { ...input, uid, clicks: 0, createdAt: now, updatedAt: now });
            });
            return null;
          } catch (e) {
            return (e as Error).message === 'taken'
              ? 'Ese código ya está en uso. Prueba con otro.'
              : 'No se pudo crear el enlace. Revisa la conexión.';
          }
        },
        // Como en el resto de la app: el cambio se ve al instante y no se espera mas de 3 s al servidor.
        async update(code, patch) {
          await settle(fs.updateDoc(ref(code), { ...patch, updatedAt: Date.now() }));
        },
        async remove(code) {
          await settle(fs.deleteDoc(ref(code)));
        },
      };
    })();
    return () => {
      cancelled = true;
      unsub();
    };
  }, [config, uid]);

  const value = useMemo<ShortData>(
    () => ({
      ready,
      items,
      base: shortBase,
      create: (i) => api.current?.create(i) ?? Promise.resolve('Aún cargando, intenta de nuevo.'),
      update: (c, p) => api.current?.update(c, p) ?? Promise.resolve(),
      remove: (c) => api.current?.remove(c) ?? Promise.resolve(),
    }),
    [ready, items, shortBase],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useShort(): ShortData {
  const v = useContext(Ctx);
  if (!v) throw new Error('useShort fuera de ShortProvider');
  return v;
}

export function shortUrl(base: string, code: string): string {
  return `${base}/${code}`;
}

/** Texto sin protocolo para mostrar: go.myappcube.com/promo */
export function shortLabel(base: string, code: string): string {
  return shortUrl(base, code).replace(/^https?:\/\//, '');
}
