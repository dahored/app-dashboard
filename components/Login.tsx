'use client';

import { useAuth } from '@/lib/auth';

export function Login() {
  const { signIn, error } = useAuth();
  return (
    <main className="login">
      <div className="login-box">
        <span className="brand-mark lg" aria-hidden />
        <h1>Dashboard</h1>
        <p>Tus proyectos, cuentas y pagos en un solo lugar.</p>
        <button type="button" className="btn primary wide" onClick={signIn}>
          Entrar con Google
        </button>
        {error && <p className="login-error">{error}</p>}
      </div>
    </main>
  );
}
