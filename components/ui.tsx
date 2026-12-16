'use client';

import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import type { LinkItem, Section, Space } from '@/lib/types';
import { Trash2, X } from 'lucide-react';
import { Modal } from './Modal';

export type Dialog =
  | { type: 'space'; space?: Space }
  | { type: 'section'; spaceId: string; section?: Section }
  | { type: 'link'; spaceId: string; sectionId: string; parentId?: string | null; link?: LinkItem }
  | { type: 'import'; spaceId: string; sectionId: string };

type ConfirmOpts = { title: string; body: React.ReactNode; action: string };

type UI = {
  dialog: Dialog | null;
  openDialog: (d: Dialog) => void;
  closeDialog: () => void;
  confirm: (o: ConfirmOpts) => Promise<boolean>;
  toast: (msg: string) => void;
  paletteOpen: boolean;
  setPaletteOpen: (v: boolean) => void;
};

const Ctx = createContext<UI | null>(null);

export function UIProvider({ children }: { children: React.ReactNode }) {
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [ask, setAsk] = useState<ConfirmOpts | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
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
                Cancelar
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
