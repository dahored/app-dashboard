'use client';

import { useMemo, useState } from 'react';
import { Check, Circle, CircleDot, Download, FolderInput, Pencil, Plus, X, type LucideIcon } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useData } from '@/lib/data';
import { guessSectionIcon, guessSpaceIcon, sectionIcon, SPACE_ICONS, SpaceIcon } from '@/lib/icons';
import { Favicon } from './Favicon';
import { LinkPanel } from './LinkPanel';
import { Select, type SelectOption } from './Select';
import { kindOf, relationLabel, relationsOf } from '@/lib/links';
import type { Relation } from '@/lib/types';
import { SPACE_COLORS } from '@/lib/types';
import { hostOf, isValidUrl, normalizeUrl, placeOf, plural, titleFromUrl } from '@/lib/util';
import { PlaceBadge } from './PlaceBadge';
import { Modal } from './Modal';
import { Spinner } from './Loading';
import { useUI, type Dialog } from './ui';
import { useT } from '@/lib/i18n';
import { SIGNUP_METHODS, SignupIcon, signupMethod, type SignupMethod } from '@/lib/signup';

type Of<T extends Dialog['type']> = Extract<Dialog, { type: T }>;

function Footer({
  onClose,
  label,
  disabled,
  loading,
  icon: Icon = Check,
}: {
  onClose: () => void;
  label: string;
  disabled?: boolean;
  /** Mientras guarda: rueda en el boton y no se puede volver a enviar. */
  loading?: boolean;
  icon?: LucideIcon;
}) {
  const t = useT();
  return (
    <>
      <button type="button" className="btn" onClick={onClose} disabled={loading}>
        <X size={16} />
        {t('Cancelar')}
      </button>
      <button type="submit" className="btn primary" disabled={disabled || loading} aria-busy={loading}>
        {loading ? <Spinner size={16} /> : <Icon size={16} />}
        {label}
      </button>
    </>
  );
}

function SpaceDialog({ d, onClose }: { d: Of<'space'>; onClose: () => void }) {
  const data = useData();
  const t = useT();
  const ui = useUI();
  const router = useRouter();
  const [name, setName] = useState(d.space?.name ?? '');
  const [color, setColor] = useState(d.space?.color ?? SPACE_COLORS[6]);
  // Mientras no elijas un icono, se sugiere uno segun el nombre.
  const [picked, setPicked] = useState<string | null>(d.space?.icon ?? null);
  const icon = picked ?? guessSpaceIcon(name);
  const ok = name.trim().length > 0;
  const [saving, setSaving] = useState(false);
  const submit = async () => {
    if (!ok || saving) return;
    setSaving(true);
    if (d.space) {
      await data.updateSpace(d.space.id, { name: name.trim(), color, icon });
      ui.toast(t('Cambios guardados'));
    } else {
      router.push(`/spaces/${await data.createSpace(name.trim(), color, icon)}`);
      ui.toast(t('Espacio creado'));
    }
    onClose();
  };
  return (
    <Modal
      title={t(d.space ? 'Editar espacio' : 'Nuevo espacio')}
      width={500}
      onClose={onClose}
      onSubmit={submit}
      footer={<Footer onClose={onClose} label={t(d.space ? 'Guardar' : 'Crear espacio')} disabled={!ok} loading={saving} icon={d.space ? Check : Plus} />}
    >
      <label className="field">
        <span>{t('Nombre')}</span>
        <input
          className="input"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder={t('Clipping, Streaming, Finanzas…')}
          maxLength={40}
          autoFocus
          autoComplete="off"
          data-1p-ignore
          data-lpignore="true"
        />
      </label>
      <IconGrid value={icon} color={color} onPick={setPicked} />
      <div className="field">
        <span>{t('Color')}</span>
        <div className="swatches" role="radiogroup" aria-label={t('Color')}>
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

/** Cuadricula de iconos (espacios y secciones), con el color del espacio. */
function IconGrid({ value, color, onPick }: { value: string; color: string; onPick: (k: string) => void }) {
  const t = useT();
  return (
    <div className="field">
      <span>{t('Icono')}</span>
      <div className="icon-grid" role="radiogroup" aria-label={t('Icono')} style={{ ['--c' as string]: color }}>
        {Object.entries(SPACE_ICONS).map(([key, Icon]) => (
          <button
            key={key}
            type="button"
            role="radio"
            aria-checked={key === value}
            aria-label={key}
            className={`icon-opt${key === value ? ' on' : ''}`}
            onClick={() => onPick(key)}
          >
            <Icon size={18} />
          </button>
        ))}
      </div>
    </div>
  );
}

function SectionDialog({ d, onClose }: { d: Of<'section'>; onClose: () => void }) {
  const data = useData();
  const t = useT();
  const ui = useUI();
  const [name, setName] = useState(d.section?.name ?? '');
  // Mientras no elijas un icono, se sugiere uno segun el nombre.
  const [picked, setPicked] = useState<string | null>(d.section?.icon ?? null);
  const icon = picked ?? guessSectionIcon(name);
  const color = data.spaces.find((s) => s.id === d.spaceId)?.color ?? SPACE_COLORS[6];
  const ok = name.trim().length > 0;
  const [saving, setSaving] = useState(false);
  const submit = async () => {
    if (!ok || saving) return;
    setSaving(true);
    if (d.section) await data.updateSection(d.section.id, { name: name.trim(), icon });
    else await data.createSection(d.spaceId, name.trim(), icon);
    ui.toast(t(d.section ? 'Cambios guardados' : 'Sección creada'));
    onClose();
  };
  return (
    <Modal
      title={t(d.section ? 'Editar sección' : 'Nueva sección')}
      width={500}
      onClose={onClose}
      onSubmit={submit}
      footer={<Footer onClose={onClose} label={t(d.section ? 'Guardar' : 'Crear sección')} disabled={!ok} loading={saving} icon={d.section ? Check : Plus} />}
    >
      <label className="field">
        <span>{t('Nombre')}</span>
        <input
          className="input"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder={t('Plataformas, Pagos, Cuentas…')}
          maxLength={40}
          autoFocus
          autoComplete="off"
          data-1p-ignore
          data-lpignore="true"
        />
      </label>
      <IconGrid value={icon} color={color} onPick={setPicked} />
    </Modal>
  );
}

function LinkDialog({ d, onClose }: { d: Of<'link'>; onClose: () => void }) {
  const data = useData();
  const t = useT();
  const l = d.link;
  const [title, setTitle] = useState(l?.title ?? '');
  const [url, setUrl] = useState(l?.url ?? '');
  // Otras direcciones de la misma app (local, red local, remota).
  const [alts, setAlts] = useState<string[]>(l?.alts ?? []);
  const [account, setAccount] = useState(l?.account ?? '');
  const [signupBy, setSignupBy] = useState<string>(l?.signup?.method ?? '');
  const [signupId, setSignupId] = useState(l?.signup?.id ?? '');
  // Correos y usuarios ya usados en otras cuentas, para autocompletar.
  const knownIds = useMemo(
    () => [...new Set(data.links.map((x) => x.signup?.id).filter((v): v is string => !!v))].sort(),
    [data.links],
  );
  const signupOptions: SelectOption[] = [
    { value: '', label: t('Sin definir') },
    ...SIGNUP_METHODS.map((m) => ({ value: m.id, label: t(m.label), icon: <SignupIcon method={m.id} size={20} /> })),
  ];
  const [note, setNote] = useState(l?.note ?? '');
  const [tags, setTags] = useState((l?.tags ?? []).join(', '));
  const [sectionId, setSectionId] = useState(l?.sectionId ?? d.sectionId);
  const [parentId, setParentId] = useState<string>(l?.parentId ?? d.parentId ?? '');
  // Los enlaces que creo esta app se editan aqui; los que vienen de otra app solo se muestran.
  const allRelations = useMemo(() => (l ? relationsOf(l.id, data.links) : []), [l, data.links]);
  const incoming = allRelations.filter((r) => r.dir === 'in');
  const [relations, setRelations] = useState<Relation[]>(() => allRelations.filter((r) => r.dir !== 'in'));
  const ui = useUI();
  const [linking, setLinking] = useState(relations.length > 0);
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
        const Icon = sectionIcon(s);
        return {
          value: s.id,
          label: s.name,
          group: sp.name,
          icon: <Icon size={17} style={{ color: sp.color }} />,
        };
      }),
  );

  const parentOptions: SelectOption[] = [{ value: '', label: t('Ninguna') }, ...parents.map((p) => linkOption(p))];


  const urlOk = isValidUrl(url);
  const altsOk = alts.every((a) => !a.trim() || isValidUrl(a));
  const ok = urlOk && altsOk && title.trim().length > 0;
  const setAlt = (i: number, v: string) => setAlts((xs) => xs.map((x, j) => (j === i ? v : x)));
  // La direccion elegida pasa a ser la principal y la principal queda como otra direccion.
  const makePrimary = (i: number) => {
    const next = alts[i];
    setAlts((xs) => xs.map((x, j) => (j === i ? url : x)));
    setUrl(next);
  };

  const [saving, setSaving] = useState(false);
  const submit = async () => {
    setTouched(true);
    if (!ok || saving) return;
    const section = data.sections.find((s) => s.id === sectionId);
    if (!section) return;
    const fields = {
      spaceId: section.spaceId,
      sectionId,
      parentId: parents.some((p) => p.id === parentId) ? parentId : null,
      title: title.trim(),
      url: normalizeUrl(url),
      alts: [...new Set(alts.filter((a) => a.trim()).map(normalizeUrl))].filter((a) => a !== normalizeUrl(url)),
      account: account.trim(),
      signup: signupBy ? { method: signupBy as SignupMethod, id: signupId.trim() } : null,
      note: note.trim(),
      tags: tags
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
      // Si se desmarca "Enlazar app", se quitan todos los enlaces.
      relations: linking ? relations : [],
    };
    setSaving(true);
    if (l) await data.updateLink(l.id, fields);
    else await data.createLinks([fields]);
    ui.toast(t(l ? 'Cambios guardados' : 'Acceso agregado'));
    onClose();
  };

  return (
    <Modal
      title={t(l ? 'Editar acceso' : d.parentId ? 'Nueva subcuenta' : 'Nuevo acceso')}
      width={560}
      onClose={onClose}
      onSubmit={submit}
      footer={<Footer onClose={onClose} label={t(l ? 'Guardar' : 'Agregar')} icon={l ? Check : Plus} loading={saving} />}
    >
      <div className="form-grid">
        <div className="field span-2">
          <span>{t(alts.length ? 'Direcciones' : 'Enlace')}</span>
          <div className="addr-row">
            {alts.length > 0 && (
              <span className="addr-radio on" title={t('Principal: la que abre la tarjeta')}>
                <CircleDot size={18} />
              </span>
            )}
            <span className="addr-input">
              <input
                className={`input${touched && !urlOk ? ' invalid' : ''}`}
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                onBlur={() => {
                  if (!title.trim() && isValidUrl(url)) setTitle(titleFromUrl(normalizeUrl(url)));
                }}
                placeholder={t('https://…')}
                inputMode="url"
                aria-label={t('Dirección principal')}
                autoFocus
              />
              {alts.length > 0 && isValidUrl(url) && <PlaceBadge place={placeOf(normalizeUrl(url))} />}
            </span>
            {alts.length > 0 && <span className="addr-slot" aria-hidden />}
          </div>
          {alts.map((a, i) => (
            <div className="addr-row" key={i}>
              <button
                type="button"
                className="addr-radio"
                aria-label={t('Usar como principal')}
                title={t('Usar como principal')}
                disabled={!isValidUrl(a)}
                onClick={() => makePrimary(i)}
              >
                <Circle size={18} />
              </button>
              <span className="addr-input">
                <input
                  className={`input${touched && a.trim() && !isValidUrl(a) ? ' invalid' : ''}`}
                  value={a}
                  onChange={(e) => setAlt(i, e.target.value)}
                  placeholder={t('localhost:3000 o https://…')}
                  inputMode="url"
                  aria-label={t('Otra dirección {n}', { n: i + 1 })}
                  autoFocus={!a}
                />
                {isValidUrl(a) && <PlaceBadge place={placeOf(normalizeUrl(a))} />}
              </span>
              <button
                type="button"
                className="icon-btn sm addr-slot"
                aria-label={t('Quitar dirección')}
                onClick={() => setAlts((xs) => xs.filter((_, j) => j !== i))}
              >
                <X size={16} />
              </button>
            </div>
          ))}
          {touched && (!urlOk || !altsOk) && <em>{t('Escribe un enlace válido, por ejemplo whop.com o localhost:3000')}</em>}
          <button type="button" className="btn sm add-addr" onClick={() => setAlts((xs) => [...xs, ''])}>
            <Plus size={15} />
            {t('Agregar otra dirección')}
          </button>
        </div>
        <label className="field">
          <span>{t('Nombre')}</span>
          <input
            className={`input${touched && !title.trim() ? ' invalid' : ''}`}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={60}
          />
        </label>
        <label className="field">
          <span>{t('Cuenta o usuario')}</span>
          <input
            className="input"
            value={account}
            onChange={(e) => setAccount(e.target.value)}
            placeholder={t('@usuario (opcional)')}
            maxLength={60}
          />
        </label>
        <div className="field">
          <span>{t('Cuenta creada con')}</span>
          <Select label={t('Cuenta creada con')} value={signupBy} onChange={setSignupBy} options={signupOptions} />
        </div>
        <label className="field">
          <span>{t(signupBy === 'phone' ? 'Teléfono' : 'Correo o usuario de registro')}</span>
          <input
            className="input"
            value={signupId}
            onChange={(e) => setSignupId(e.target.value)}
            placeholder={t(signupBy ? signupMethod(signupBy).placeholder : 'Elige primero con qué se creó')}
            disabled={!signupBy}
            list="signup-ids"
            maxLength={120}
            autoComplete="off"
          />
          <datalist id="signup-ids">
            {knownIds.map((v) => (
              <option key={v} value={v} />
            ))}
          </datalist>
        </label>
        <div className="field">
          <span>{t('Sección')}</span>
          <Select label={t('Sección')} value={sectionId} onChange={setSectionId} options={sectionOptions} />
        </div>
        <div className="field">
          <span>{t('Subcuenta de')}</span>
          <Select
            label={t('Subcuenta de')}
            value={parentId}
            onChange={setParentId}
            options={parentOptions}
            disabled={hasChildren || !parents.length}
          />
        </div>
        <label className="field span-2">
          <span>{t('Etiquetas')}</span>
          <input
            className="input"
            value={tags}
            onChange={(e) => setTags(e.target.value)}
            placeholder={t('separadas por coma')}
          />
        </label>
        <label className="field span-2">
          <span>{t('Descripción')}</span>
          <textarea
            className="input"
            rows={2}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder={t('Para qué la usas, condiciones, recordatorios. No guardes contraseñas.')}
            maxLength={300}
          />
        </label>
        {incoming.length > 0 && (
          <div className="field span-2">
            <span>{t('Enlazadas desde otras apps')}</span>
            <ul className="rel-list">
              {incoming.map((r) => {
                const item = data.links.find((x) => x.id === r.to);
                if (!item) return null;
                const K = kindOf(r.kind).icon;
                const sec = data.sections.find((s) => s.id === item.sectionId);
                return (
                  <li key={r.to} className="rel-row">
                    <span className="rel-kind">
                      <K size={14} />
                      {relationLabel(r, sectionName(sectionId), sec?.name ?? '')}
                    </span>
                    <Favicon url={item.url} title={item.title} size={22} />
                    <span className="rel-title">{item.title}</span>
                    <span className="rel-where">
                      {data.spaces.find((s) => s.id === item.spaceId)?.name} / {sec?.name}
                    </span>
                    <button
                      type="button"
                      className="btn sm"
                      title={t('Abrir {name} para cambiar este enlace', { name: item.title })}
                      onClick={() =>
                        ui.openDialog({ type: 'link', spaceId: item.spaceId, sectionId: item.sectionId, link: item })
                      }
                    >
                      <Pencil size={14} />
                      {t('Editar')}
                    </button>
                  </li>
                );
              })}
            </ul>
            <p className="field-hint">{t('Estos enlaces los creó la otra app; se cambian o se quitan desde ella.')}</p>
          </div>
        )}
        <LinkPanel
          incomingIds={incoming.map((r) => r.to)}
          selfId={l?.id}
          selfSectionId={sectionId}
          spaceId={data.sections.find((s) => s.id === sectionId)?.spaceId}
          enabled={linking}
          onEnabled={setLinking}
          relations={relations}
          onChange={setRelations}
        />
      </div>
    </Modal>
  );
}

function MoveSectionDialog({ d, onClose }: { d: Of<'moveSection'>; onClose: () => void }) {
  const data = useData();
  const t = useT();
  const ui = useUI();
  const router = useRouter();
  const others = data.spaces.filter((s) => s.id !== d.section.spaceId);
  const [target, setTarget] = useState<string>(others[0]?.id ?? '__new');
  const [newName, setNewName] = useState('');
  const count = data.links.filter((l) => l.sectionId === d.section.id).length;
  const options: SelectOption[] = [
    ...others.map((s) => ({
      value: s.id,
      label: s.name,
      icon: (
        <span style={{ ['--c' as string]: s.color, display: 'grid' }}>
          <SpaceIcon icon={s.icon} size={18} />
        </span>
      ),
    })),
    { value: '__new', label: t('Nuevo espacio…'), icon: <Plus size={17} /> },
  ];
  const ok = target === '__new' ? newName.trim().length > 0 : !!target;

  const [saving, setSaving] = useState(false);
  const submit = async () => {
    if (!ok || saving) return;
    setSaving(true);
    let spaceId = target;
    let spaceName = data.spaces.find((s) => s.id === target)?.name ?? '';
    if (target === '__new') {
      spaceName = newName.trim();
      const color = SPACE_COLORS[(data.spaces.length * 2 + 1) % SPACE_COLORS.length];
      spaceId = await data.createSpace(spaceName, color, guessSpaceIcon(spaceName));
    }
    await data.moveSectionToSpace(d.section.id, spaceId);
    ui.toast(t('{section} se movió a {space}.', { section: d.section.name, space: spaceName }));
    router.push(`/spaces/${spaceId}?section=${d.section.id}`);
    onClose();
  };

  return (
    <Modal
      title={t('Mover "{name}"', { name: d.section.name })}
      onClose={onClose}
      onSubmit={submit}
      footer={<Footer onClose={onClose} label={t('Mover')} disabled={!ok} loading={saving} icon={FolderInput} />}
    >
      <div className="field">
        <span>{t('Espacio de destino')}</span>
        <Select label={t('Espacio de destino')} value={target} onChange={setTarget} options={options} />
      </div>
      {target === '__new' && (
        <label className="field">
          <span>{t('Nombre del espacio nuevo')}</span>
          <input
            className="input"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder={t('Finanzas, Herramientas…')}
            maxLength={40}
            autoFocus
          />
        </label>
      )}
      <p className="field-hint">
        {count === 0
          ? t('La sección está vacía.')
          : count === 1
            ? t('Se mueve con su acceso. Sus enlaces con otras apps se conservan.')
            : t('Se mueve con sus {n} accesos. Sus enlaces con otras apps se conservan.', { n: count })}
      </p>
    </Modal>
  );
}

function ImportDialog({ d, onClose }: { d: Of<'import'>; onClose: () => void }) {
  const data = useData();
  const t = useT();
  const ui = useUI();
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
  const [saving, setSaving] = useState(false);
  const submit = async () => {
    if (!good.length || saving) return;
    setSaving(true);
    await data.createLinks(
      good.map((g) => ({ ...g, spaceId: d.spaceId, sectionId: d.sectionId, parentId: null })),
    );
    ui.toast(t('Se importaron {n}.', { n: plural(good.length, 'acceso', 'accesos') }));
    onClose();
  };
  return (
    <Modal
      title={t('Importar enlaces')}
      width={560}
      onClose={onClose}
      onSubmit={submit}
      footer={
        <Footer
          onClose={onClose}
          label={good.length ? t('Importar {n}', { n: good.length }) : t('Importar')}
          disabled={!good.length}
          loading={saving}
          icon={Download}
        />
      }
    >
      <label className="field">
        <span>{t('Un enlace por línea. Para ponerle nombre: Nombre | enlace')}</span>
        <textarea
          className="input mono"
          rows={8}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={t('whop.com\nMi TikTok | https://tiktok.com/@usuario')}
          autoFocus
        />
        {bad > 0 && <em>{bad === 1 ? t('1 línea no es un enlace válido y se omite.') : t('{n} líneas no son enlaces válidos y se omiten.', { n: bad })}</em>}
      </label>
    </Modal>
  );
}

export function Dialogs() {
  const { dialog, closeDialog } = useUI();
  if (!dialog) return null;
  if (dialog.type === 'space') return <SpaceDialog d={dialog} onClose={closeDialog} />;
  if (dialog.type === 'section') return <SectionDialog d={dialog} onClose={closeDialog} />;
  // La key hace que al saltar de una app a otra el formulario empiece limpio.
  if (dialog.type === 'link')
    return <LinkDialog key={dialog.link?.id ?? `new-${dialog.sectionId}`} d={dialog} onClose={closeDialog} />;
  if (dialog.type === 'moveSection') return <MoveSectionDialog d={dialog} onClose={closeDialog} />;
  return <ImportDialog d={dialog} onClose={closeDialog} />;
}
