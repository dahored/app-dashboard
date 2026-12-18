'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { FirebaseConfig } from './types';
import { tr } from './tr';

export type AppUser = { uid: string; name: string; email: string; photo: string | null };

type AuthState = {
  /** null = sin Firebase configurado (modo local). */
  config: FirebaseConfig | null;
  /** Dominio de los enlaces cortos, por ejemplo https://go.myappcube.com */
  shortBase: string;
  /** Si esta cuenta puede crear enlaces cortos y QR (solo los correos de SHORT_ADMINS). */
  canShorten: boolean;
  /** true si cualquier cuenta de Google puede entrar. */
  openSignup: boolean;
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
  shortAdmins,
  shortBase,
  children,
}: {
  config: FirebaseConfig | null;
  /** Vacio: entra cualquier cuenta de Google; cada una ve solo sus datos. */
  allowedEmails: string[];
  /** Correos que pueden crear enlaces cortos. Vacio: los mismos de allowedEmails (o todos). */
  shortAdmins: string[];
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
          setError(tr('La cuenta {email} no tiene acceso a este dashboard.', { email: u.email ?? '' }));
          setUser(null);
        } else if (u) {
          setError(null);
          setUser({
            uid: u.uid,
            name: u.displayName ?? u.email ?? tr('Usuario'),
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
          ? tr('Este dominio no está autorizado en Firebase Authentication.')
          : code === 'auth/operation-not-allowed'
            ? tr('Activa el proveedor de Google en Firebase Authentication.')
            : tr('No se pudo iniciar sesión. Intenta de nuevo.'),
      );
    }
  }, [config]);

  const signOut = useCallback(async () => {
    if (!config) return;
    const [{ getFirebaseAuth }, fa] = await Promise.all([import('./firebase'), import('firebase/auth')]);
    await fa.signOut(getFirebaseAuth(config));
  }, [config]);

  const value = useMemo(
    () => {
      const admins = shortAdmins.length ? shortAdmins : allowedEmails;
      const canShorten = !config || !admins.length || admins.includes((user?.email ?? '').toLowerCase());
      const openSignup = !allowedEmails.length;
      return { config, shortBase, canShorten, openSignup, user, loading, error, signIn, signOut };
    },
    [config, shortBase, shortAdmins, allowedEmails, user, loading, error, signIn, signOut],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth(): AuthState {
  const v = useContext(Ctx);
  if (!v) throw new Error('useAuth fuera de AuthProvider');
  return v;
}
