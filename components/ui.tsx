'use client';

import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import type { LinkItem, Section, Space } from '@/lib/types';
import { ExternalLink, ShieldAlert, Trash2, X } from 'lucide-react';
import { hostOf } from '@/lib/util';
import { useT } from '@/lib/i18n';
import { Favicon } from './Favicon';
import { Modal } from './Modal';

export type Dialog =
  | { type: 'space'; space?: Space }
  | { type: 'section'; spaceId: string; section?: Section }
  | { type: 'link'; spaceId: string; sectionId: string; parentId?: string | null; link?: LinkItem }
  | { type: 'import'; spaceId: string; sectionId: string }
  | { type: 'moveSection'; section: Section };

type ConfirmOpts = { title: string; body: React.ReactNode; action: string };

type UI = {
  dialog: Dialog | null;
  openDialog: (d: Dialog) => void;
  closeDialog: () => void;
  confirm: (o: ConfirmOpts) => Promise<boolean>;
  toast: (msg: string) => void;
  /** Accesos que el navegador no dejo abrir en "Abrir todo". */
  showBlocked: (links: LinkItem[]) => void;
  paletteOpen: boolean;
  setPaletteOpen: (v: boolean) => void;
};

const Ctx = createContext<UI | null>(null);

export function UIProvider({ children }: { children: React.ReactNode }) {
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const t = useT();
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [ask, setAsk] = useState<ConfirmOpts | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [blocked, setBlocked] = useState<LinkItem[] | null>(null);
  const resolver = useRef<((v: boolean) => void) | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const confirm = useCallback((o: ConfirmOpts) => {
    setAsk(o);
    return new Promise<boolean>((res) => {
      resolver.current = res;
    });
  }, []);

  const answer = useCallback((v: boolean) => {
    resolver.current?.(v);
    resolver.current = null;
    setAsk(null);
  }, []);

  const toast = useCallback((msg: string) => {
    setToastMsg(msg);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setToastMsg(null), 4000);
  }, []);

  const value = useMemo<UI>(
    () => ({
      dialog,
      openDialog: setDialog,
      closeDialog: () => setDialog(null),
      confirm,
      toast,
      showBlocked: setBlocked,
      paletteOpen,
      setPaletteOpen,
    }),
    [dialog, confirm, toast, paletteOpen],
  );

  return (
    <Ctx.Provider value={value}>
      {children}
      {ask && (
        <Modal
          title={ask.title}
          width={400}
          onClose={() => answer(false)}
          onSubmit={() => answer(true)}
          footer={
            <>
              <button type="button" className="btn" onClick={() => answer(false)} autoFocus>
                <X size={16} />
                {t('Cancelar')}
              </button>
              <button type="submit" className="btn danger">
                <Trash2 size={16} />
                {ask.action}
              </button>
            </>
          }
        >
          <p className="confirm-text">{ask.body}</p>
        </Modal>
      )}
      {blocked && (
        <Modal
          title={blocked.length === 1 ? t('Chrome bloqueó 1 pestaña') : t('Chrome bloqueó {n} pestañas', { n: blocked.length })}
          width={520}
          onClose={() => setBlocked(null)}
          footer={
            <button type="button" className="btn primary" onClick={() => setBlocked(null)}>
              <X size={16} />
              {t('Cerrar')}
            </button>
          }
        >
          <div className="blocked-help">
            <ShieldAlert size={20} />
            <p>
              {t('El navegador solo deja abrir una pestaña por clic. Para que')} <b>{t('Abrir todo')}</b>{' '}
              {t('funcione siempre, permite las ventanas emergentes de este sitio una sola vez: en la barra de direcciones toca el icono de ventana bloqueada, elige')}{' '}
              <b>{t('Permitir siempre')}</b> {t('y listo.')}
            </p>
          </div>
          <div className="blocked-list">
            {blocked.map((l) => (
              <a
                key={l.id}
                className="blocked-row"
                href={l.url}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setBlocked((b) => (b && b.length > 1 ? b.filter((x) => x.id !== l.id) : null))}
              >
                <Favicon url={l.url} title={l.title} size={22} />
                <span className="blocked-title">{l.title}</span>
                <span className="blocked-host">{l.account || hostOf(l.url)}</span>
                <ExternalLink size={16} />
              </a>
            ))}
          </div>
        </Modal>
      )}
      {toastMsg && (
        <div className="toast" role="status">
          {toastMsg}
        </div>
      )}
    </Ctx.Provider>
  );
}

export function useUI(): UI {
  const v = useContext(Ctx);
  if (!v) throw new Error('useUI fuera de UIProvider');
  return v;
}
