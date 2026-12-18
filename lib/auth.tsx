'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { FirebaseConfig } from './types';

export type AppUser = { uid: string; name: string; email: string; photo: string | null };

type AuthState = {
  /** null = sin Firebase configurado (modo local). */
  config: FirebaseConfig | null;
  /** Dominio de los enlaces cortos, por ejemplo https://go.myappcube.com */
  shortBase: string;
  user: AppUser | null;
  loading: boolean;
  error: string | null;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
};

const Ctx = createContext<AuthState | null>(null);

const LOCAL_USER: AppUser = { uid: 'local', name: 'Modo local', email: 'Sin Firebase', photo: null };

export function AuthProvider({
  config,
  allowedEmails,
  shortBase,
  children,
}: {
  config: FirebaseConfig | null;
  allowedEmails: string[];
  shortBase: string;
  children: React.ReactNode;
}) {
  const [user, setUser] = useState<AppUser | null>(config ? null : LOCAL_USER);
  const [loading, setLoading] = useState(!!config);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!config) return;
    let unsub = () => {};
    let cancelled = false;
    (async () => {
      const [{ getFirebaseAuth }, fa] = await Promise.all([import('./firebase'), import('firebase/auth')]);
      if (cancelled) return;
      const auth = getFirebaseAuth(config);
      unsub = fa.onAuthStateChanged(auth, async (u) => {
        if (u && allowedEmails.length && !allowedEmails.includes((u.email ?? '').toLowerCase())) {
          await fa.signOut(auth);
          setError(`La cuenta ${u.email} no tiene acceso a este dashboard.`);
          setUser(null);
        } else if (u) {
          setError(null);
          setUser({
            uid: u.uid,
            name: u.displayName ?? u.email ?? 'Usuario',
            email: u.email ?? '',
            photo: u.photoURL,
          });
        } else {
          setUser(null);
        }
        setLoading(false);
      });
    })();
    return () => {
      cancelled = true;
      unsub();
    };
  }, [config, allowedEmails]);

  const signIn = useCallback(async () => {
    if (!config) return;
    setError(null);
    try {
      const [{ getFirebaseAuth }, fa] = await Promise.all([import('./firebase'), import('firebase/auth')]);
      const provider = new fa.GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      await fa.signInWithPopup(getFirebaseAuth(config), provider);
    } catch (e) {
      const code = (e as { code?: string }).code ?? '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') return;
      setError(
        code === 'auth/unauthorized-domain'
          ? 'Este dominio no esta autorizado en Firebase Authentication.'
          : code === 'auth/operation-not-allowed'
            ? 'Activa el proveedor de Google en Firebase Authentication.'
            : 'No se pudo iniciar sesion. Intenta de nuevo.',
      );
    }
  }, [config]);

  const signOut = useCallback(async () => {
    if (!config) return;
    const [{ getFirebaseAuth }, fa] = await Promise.all([import('./firebase'), import('firebase/auth')]);
    await fa.signOut(getFirebaseAuth(config));
  }, [config]);

  const value = useMemo(
    () => ({ config, shortBase, user, loading, error, signIn, signOut }),
    [config, shortBase, user, loading, error, signIn, signOut],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth(): AuthState {
  const v = useContext(Ctx);
  if (!v) throw new Error('useAuth fuera de AuthProvider');
  return v;
}
