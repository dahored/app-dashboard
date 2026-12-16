'use client';

import { useMemo, useState } from 'react';
import { Check, Download, Plus, X, type LucideIcon } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useData } from '@/lib/data';
import { guessSpaceIcon, sectionIcon, SPACE_ICONS } from '@/lib/icons';
import { Favicon } from './Favicon';
import { MultiSelect, Select, type SelectOption } from './Select';
import { isPaymentSectionName, relatedIds } from '@/lib/links';
import { SPACE_COLORS } from '@/lib/types';
import { hostOf, isValidUrl, normalizeUrl, titleFromUrl } from '@/lib/util';
import { Modal } from './Modal';
import { useUI, type Dialog } from './ui';

type Of<T extends Dialog['type']> = Extract<Dialog, { type: T }>;

function Footer({
  onClose,
  label,
  disabled,
  icon: Icon = Check,
}: {
  onClose: () => void;
  label: string;
  disabled?: boolean;
  icon?: LucideIcon;
}) {
  return (
    <>
      <button type="button" className="btn" onClick={onClose}>
        <X size={16} />
        Cancelar
      </button>
      <button type="submit" className="btn primary" disabled={disabled}>
        <Icon size={16} />
        {label}
      </button>
    </>
  );
}

function SpaceDialog({ d, onClose }: { d: Of<'space'>; onClose: () => void }) {
  const data = useData();
  const router = useRouter();
  const [name, setName] = useState(d.space?.name ?? '');
  const [color, setColor] = useState(d.space?.color ?? SPACE_COLORS[6]);
  // Mientras no elijas un icono, se sugiere uno segun el nombre.
  const [picked, setPicked] = useState<string | null>(d.space?.icon ?? null);
  const icon = picked ?? guessSpaceIcon(name);
  const ok = name.trim().length > 0;
  const submit = async () => {
    if (!ok) return;
    onClose();
    if (d.space) await data.updateSpace(d.space.id, { name: name.trim(), color, icon });
    else router.push(`/s/${await data.createSpace(name.trim(), color, icon)}`);
  };
  return (
    <Modal
      title={d.space ? 'Editar espacio' : 'Nuevo espacio'}
      width={500}
      onClose={onClose}
      onSubmit={submit}
      footer={<Footer onClose={onClose} label={d.space ? 'Guardar' : 'Crear espacio'} disabled={!ok} icon={d.space ? Check : Plus} />}
    >
      <label className="field">
        <span>Nombre</span>
        <input
          className="input"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Clipping, Streaming, Finanzas…"
          maxLength={40}
          autoFocus
        />
      </label>
      <div className="field">
        <span>Icono</span>
        <div className="icon-grid" role="radiogroup" aria-label="Icono" style={{ ['--c' as string]: color }}>
          {Object.entries(SPACE_ICONS).map(([key, Icon]) => (
            <button
              key={key}
              type="button"
              role="radio"
              aria-checked={key === icon}
              aria-label={key}
              className={`icon-opt${key === icon ? ' on' : ''}`}
              onClick={() => setPicked(key)}
            >
              <Icon size={18} />
            </button>
          ))}
        </div>
      </div>
      <div className="field">
        <span>Color</span>
        <div className="swatches" role="radiogroup" aria-label="Color">
          {SPACE_COLORS.map((c) => (
            <button
              key={c}
              type="button"
              role="radio"
              aria-checked={c === color}
              aria-label={c}
              className={`swatch${c === color ? ' on' : ''}`}
              style={{ background: c }}
              onClick={() => setColor(c)}
            />
          ))}
        </div>
      </div>
    </Modal>
  );
}

function SectionDialog({ d, onClose }: { d: Of<'section'>; onClose: () => void }) {
  const data = useData();
  const [name, setName] = useState(d.section?.name ?? '');
  const ok = name.trim().length > 0;
  const submit = async () => {
    if (!ok) return;
    onClose();
    if (d.section) await data.updateSection(d.section.id, name.trim());
    else await data.createSection(d.spaceId, name.trim());
  };
  return (
    <Modal
      title={d.section ? 'Renombrar sección' : 'Nueva sección'}
      onClose={onClose}
      onSubmit={submit}
      footer={<Footer onClose={onClose} label={d.section ? 'Guardar' : 'Crear sección'} disabled={!ok} icon={d.section ? Check : Plus} />}
    >
      <label className="field">
        <span>Nombre</span>
        <input
          className="input"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Plataformas, Pagos, Cuentas…"
          maxLength={40}
          autoFocus
        />
      </label>
    </Modal>
  );
}

function LinkDialog({ d, onClose }: { d: Of<'link'>; onClose: () => void }) {
  const data = useData();
  const l = d.link;
  const [title, setTitle] = useState(l?.title ?? '');
  const [url, setUrl] = useState(l?.url ?? '');
  const [account, setAccount] = useState(l?.account ?? '');
  const [note, setNote] = useState(l?.note ?? '');
  const [tags, setTags] = useState((l?.tags ?? []).join(', '));
  const [sectionId, setSectionId] = useState(l?.sectionId ?? d.sectionId);
  const [parentId, setParentId] = useState<string>(l?.parentId ?? d.parentId ?? '');
  const [linked, setLinked] = useState<string[]>(() => (l ? relatedIds(l.id, data.links) : []));
  const [touched, setTouched] = useState(false);

  const hasChildren = !!l && data.links.some((x) => x.parentId === l.id);
  const parents = useMemo(
    () => data.links.filter((x) => x.sectionId === sectionId && !x.parentId && x.id !== l?.id),
    [data.links, sectionId, l?.id],
  );

  const spaceOf = (id: string) => data.spaces.find((s) => s.id === id);
  const sectionName = (id: string) => data.sections.find((s) => s.id === id)?.name ?? '';
  const linkOption = (p: (typeof data.links)[number], group?: string): SelectOption => ({
    value: p.id,
    label: p.title,
    hint: p.account || hostOf(p.url),
    group,
    icon: <Favicon url={p.url} title={p.title} size={20} />,
  });

  // Secciones agrupadas por espacio, en el orden de la barra lateral.
  const sectionOptions: SelectOption[] = data.spaces.flatMap((sp) =>
    data.sections
      .filter((s) => s.spaceId === sp.id)
      .map((s) => {
        const Icon = sectionIcon(s.name);
        return {
          value: s.id,
          label: s.name,
          group: sp.name,
          icon: <Icon size={17} style={{ color: sp.color }} />,
        };
      }),
  );

  const parentOptions: SelectOption[] = [{ value: '', label: 'Ninguna' }, ...parents.map((p) => linkOption(p))];

  // Un acceso normal se enlaza con apps de pagos; una app de pagos, con las apps que le pagan.
  const isPay = (secId: string) => isPaymentSectionName(sectionName(secId));
  const thisIsPayment = isPay(sectionId);
  const linkOptions: SelectOption[] = data.spaces.flatMap((sp) =>
    data.sections
      .filter((s) => s.spaceId === sp.id && isPaymentSectionName(s.name) !== thisIsPayment)
      .flatMap((s) =>
        data.links
          .filter((x) => x.sectionId === s.id && x.id !== l?.id)
          .map((x) => linkOption(x, `${sp.name} / ${s.name}`)),
      ),
  );
  const linkLabel = thisIsPayment ? 'Apps que te pagan aquí' : 'Enlazar con pagos';

  const urlOk = isValidUrl(url);
  const ok = urlOk && title.trim().length > 0;

  const submit = async () => {
    setTouched(true);
    if (!ok) return;
    const section = data.sections.find((s) => s.id === sectionId);
    if (!section) return;
    const fields = {
      spaceId: section.spaceId,
      sectionId,
      parentId: parents.some((p) => p.id === parentId) ? parentId : null,
      title: title.trim(),
      url: normalizeUrl(url),
      account: account.trim(),
      note: note.trim(),
      tags: tags
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
      // Solo se guardan los que siguen siendo opciones validas para esta seccion.
      linkedIds: linked.filter((v) => linkOptions.some((o) => o.value === v)),
    };
    onClose();
    if (l) await data.updateLink(l.id, fields);
    else await data.createLinks([fields]);
  };

  return (
    <Modal
      title={l ? 'Editar acceso' : d.parentId ? 'Nueva subcuenta' : 'Nuevo acceso'}
      width={560}
      onClose={onClose}
      onSubmit={submit}
      footer={<Footer onClose={onClose} label={l ? 'Guardar' : 'Agregar'} icon={l ? Check : Plus} />}
    >
      <div className="form-grid">
        <label className="field span-2">
          <span>Enlace</span>
          <input
            className={`input${touched && !urlOk ? ' invalid' : ''}`}
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            onBlur={() => {
              if (!title.trim() && isValidUrl(url)) setTitle(titleFromUrl(normalizeUrl(url)));
            }}
            placeholder="https://…"
            inputMode="url"
            autoFocus
          />
          {touched && !urlOk && <em>Escribe un enlace válido, por ejemplo whop.com</em>}
        </label>
        <label className="field">
          <span>Nombre</span>
          <input
            className={`input${touched && !title.trim() ? ' invalid' : ''}`}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={60}
          />
        </label>
        <label className="field">
          <span>Cuenta o usuario</span>
          <input
            className="input"
            value={account}
            onChange={(e) => setAccount(e.target.value)}
            placeholder="@usuario (opcional)"
            maxLength={60}
          />
        </label>
        <div className="field">
          <span>Sección</span>
          <Select label="Sección" value={sectionId} onChange={setSectionId} options={sectionOptions} />
        </div>
        <div className="field">
          <span>Subcuenta de</span>
          <Select
            label="Subcuenta de"
            value={parentId}
            onChange={setParentId}
            options={parentOptions}
            disabled={hasChildren || !parents.length}
          />
        </div>
        <div className="field">
          <span>{linkLabel}</span>
          <MultiSelect
            label={linkLabel}
            values={linked}
            onChange={setLinked}
            options={linkOptions}
            empty={
              thisIsPayment
                ? 'Aún no hay apps en otras secciones.'
                : 'Aún no tienes apps de pagos. Crea una sección llamada Pagos y agrega ahí Whop, Strike, etc.'
            }
          />
        </div>
        <label className="field">
          <span>Etiquetas</span>
          <input
            className="input"
            value={tags}
            onChange={(e) => setTags(e.target.value)}
            placeholder="separadas por coma"
          />
        </label>
        <p className="field-hint span-2">
          {thisIsPayment
            ? 'Elige las apps que te pagan en esta plataforma, por ejemplo ElevenLabs y Kick en Strike.'
            : 'Elige dónde recibes el dinero de esta app, por ejemplo Clipea en Whop. Puedes elegir varias.'}{' '}
          El enlace se ve en las dos tarjetas.
        </p>
        <label className="field span-2">
          <span>Nota</span>
          <textarea
            className="input"
            rows={2}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Opcional. No guardes contraseñas aquí."
            maxLength={300}
          />
        </label>
      </div>
    </Modal>
  );
}

function ImportDialog({ d, onClose }: { d: Of<'import'>; onClose: () => void }) {
  const data = useData();
  const [text, setText] = useState('');
  const parsed = useMemo(
    () =>
      text
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean)
        .map((line) => {
          const i = line.lastIndexOf('|');
          const rawUrl = (i >= 0 ? line.slice(i + 1) : line).trim();
          const name = i >= 0 ? line.slice(0, i).trim() : '';
          return isValidUrl(rawUrl)
            ? { title: name || titleFromUrl(normalizeUrl(rawUrl)), url: normalizeUrl(rawUrl) }
            : null;
        }),
    [text],
  );
  const good = parsed.filter((p): p is { title: string; url: string } => !!p);
  const bad = parsed.length - good.length;
  const submit = async () => {
    if (!good.length) return;
    onClose();
    await data.createLinks(
      good.map((g) => ({ ...g, spaceId: d.spaceId, sectionId: d.sectionId, parentId: null })),
    );
  };
  return (
    <Modal
      title="Importar enlaces"
      width={560}
      onClose={onClose}
      onSubmit={submit}
      footer={
        <Footer
          onClose={onClose}
          label={good.length ? `Importar ${good.length}` : 'Importar'}
          disabled={!good.length}
          icon={Download}
        />
      }
    >
      <label className="field">
        <span>Un enlace por línea. Para ponerle nombre: Nombre | enlace</span>
        <textarea
          className="input mono"
          rows={8}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={'whop.com\nMi TikTok | https://tiktok.com/@usuario'}
          autoFocus
        />
        {bad > 0 && <em>{bad === 1 ? '1 línea no es un enlace válido y se omite.' : `${bad} líneas no son enlaces válidos y se omiten.`}</em>}
      </label>
    </Modal>
  );
}

export function Dialogs() {
  const { dialog, closeDialog } = useUI();
  if (!dialog) return null;
  if (dialog.type === 'space') return <SpaceDialog d={dialog} onClose={closeDialog} />;
  if (dialog.type === 'section') return <SectionDialog d={dialog} onClose={closeDialog} />;
  if (dialog.type === 'link') return <LinkDialog d={dialog} onClose={closeDialog} />;
  return <ImportDialog d={dialog} onClose={closeDialog} />;
}
