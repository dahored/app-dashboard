'use client';

import { ExternalLink, Plus, ShieldCheck, Wallet } from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '@/lib/auth';
import { Spinner } from './Loading';
import { Favicon } from './Favicon';
import { Logo } from './Logo';

const PREVIEW = [
  { title: 'Plataformas', items: [['Vyro', 'vyro.com'], ['Clipeamos', 'clipeamos.com']] },
  { title: 'Pagos', items: [['Whop', 'whop.com']] },
  { title: 'Cuentas', items: [['TikTok', 'tiktok.com'], ['YouTube', 'youtube.com']] },
];

export function Login() {
  const { signIn, error } = useAuth();
  const [pending, setPending] = useState(false);
  const start = async () => {
    setPending(true);
    try {
      await signIn();
    } finally {
      setPending(false);
    }
  };
  return (
    <main className="login">
      <section className="login-main">
        <div className="login-box">
          <div className="brand lg">
            <Logo size={30} />
            Cubby
          </div>
          <h1>Todas tus pestañas, en orden.</h1>
          <p>Tus plataformas, cuentas y pagos agrupados por espacio. Un clic abre lo que necesitas.</p>
          <button type="button" className="btn provider" onClick={start} disabled={pending} aria-busy={pending}>
            {pending ? <Spinner size={18} /> : <Favicon url="https://google.com" title="G" size={20} />}
            {pending ? 'Conectando con Google…' : 'Continuar con Google'}
          </button>
          {error && <p className="login-error">{error}</p>}
          <p className="login-note">
            <ShieldCheck size={16} />
            Solo entran las cuentas autorizadas.
          </p>
        </div>
      </section>

      {/* Vista previa estatica de como se ve un espacio. */}
      <aside className="login-preview" aria-hidden style={{ ['--c' as string]: '#f5437f' }}>
        <div className="preview-window">
          <div className="preview-head">
            <span className="preview-title">Clipping</span>
            <span className="btn sm">
              <ExternalLink size={14} />
              Abrir todo
            </span>
            <span className="btn sm primary">
              <Plus size={14} />
              Sección
            </span>
          </div>
          {PREVIEW.map((sec) => (
            <div className="preview-section" key={sec.title}>
              <h2>{sec.title}</h2>
              <div className="preview-grid">
                {sec.items.map(([title, host]) => (
                  <div className="card" key={host}>
                    <span className="card-main">
                      <Favicon url={`https://${host}`} title={title} />
                      <span className="card-text">
                        <span className="card-title">{title}</span>
                        <span className="card-sub">
                          <span className="trunc">{host}</span>
                          {sec.title === 'Plataformas' && (
                            <span className="card-tag">
                              <Wallet size={12} />
                              Whop
                            </span>
                          )}
                        </span>
                      </span>
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </aside>
    </main>
  );
}
