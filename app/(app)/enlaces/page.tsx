'use client';

import { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  Lock,
  MousePointerClick,
  Pencil,
  Plus,
  QrCode,
  Shuffle,
  Trash2,
} from 'lucide-react';
import { Favicon } from '@/components/Favicon';
import { Menu } from '@/components/Menu';
import { Modal } from '@/components/Modal';
import { downloadQr, QrView } from '@/components/QrCode';
import { useUI } from '@/components/ui';
import {
  codeProblem,
  DEFAULT_QR,
  randomCode,
  shortLabel,
  shortUrl,
  useShort,
  type QrStyle,
  type ShortLink,
} from '@/lib/short';
import { hostOf, isValidUrl, normalizeUrl, plural, titleFromUrl } from '@/lib/util';

/* ---------- Opciones de estilo del QR ---------- */

const DOTS: { value: QrStyle['dots']; label: string }[] = [
  { value: 'rounded', label: 'Redondeado' },
  { value: 'dots', label: 'Puntos' },
  { value: 'classy-rounded', label: 'Elegante' },
  { value: 'extra-rounded', label: 'Suave' },
  { value: 'square', label: 'Clásico' },
];

const CORNERS: { value: QrStyle['corners']; label: string }[] = [
  { value: 'extra-rounded', label: 'Redondeadas' },
  { value: 'dot', label: 'Círculo' },
  { value: 'square', label: 'Cuadradas' },
];

const LOGOS: { value: QrStyle['logo']; label: string }[] = [
  { value: 'site', label: 'Logo del sitio' },
  { value: 'cubby', label: 'Logo de Cubby' },
  { value: 'none', label: 'Sin logo' },
];

/** Colores solidos y degradados. Todos oscuros: un QR claro sobre blanco no se lee. */
const COLORS: { color: string; color2: string | null; name: string }[] = [
  { color: '#111318', color2: null, name: 'Negro' },
  { color: '#4338ca', color2: null, name: 'Índigo' },
  { color: '#6d28d9', color2: null, name: 'Violeta' },
  { color: '#be185d', color2: null, name: 'Fucsia' },
  { color: '#c2410c', color2: null, name: 'Naranja' },
  { color: '#0f766e', color2: null, name: 'Verde azulado' },
  { color: '#4338ca', color2: '#be185d', name: 'Índigo a fucsia' },
  { color: '#0f766e', color2: '#4338ca', name: 'Verde a índigo' },
  { color: '#c2410c', color2: '#be185d', name: 'Naranja a fucsia' },
];

function Choice<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <div className="field">
      <span>{label}</span>
      <div className="pills" role="radiogroup" aria-label={label}>
        {options.map((o) => (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={o.value === value}
            className={`pill sm${o.value === value ? ' on' : ''}`}
            onClick={() => onChange(o.value)}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}

/* ---------- Crear / editar ---------- */

function ShortDialog({ item, onClose }: { item: ShortLink | null; onClose: () => void }) {
  const short = useShort();
  const ui = useUI();
  const [target, setTarget] = useState(item?.target ?? '');
  const [title, setTitle] = useState(item?.title ?? '');
  const [code, setCode] = useState(item?.code ?? randomCode());
  const [isPublic, setPublic] = useState(item?.public ?? true);
  const [qr, setQr] = useState<QrStyle>(item?.qr ?? DEFAULT_QR);
  const [touched, setTouched] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const targetOk = isValidUrl(target);
  const codeError = item ? null : codeProblem(code, (c) => short.items.some((x) => x.code.toLowerCase() === c.toLowerCase()));
  const ok = targetOk && !codeError;
  const url = shortUrl(short.base, code);
  const normTarget = targetOk ? normalizeUrl(target) : '';
  const set = (patch: Partial<QrStyle>) => setQr((q) => ({ ...q, ...patch }));

  const submit = async () => {
    setTouched(true);
    if (!ok || saving) return;
    const fields = {
      title: title.trim() || titleFromUrl(normTarget),
      target: normTarget,
      public: isPublic,
      qr,
    };
    setSaving(true);
    if (item) {
      await short.update(item.code, fields);
      onClose();
      ui.toast(item.target !== normTarget ? 'Destino actualizado. El QR sigue siendo el mismo.' : 'Enlace guardado');
      return;
    }
    const err = await short.create({ ...fields, code });
    setSaving(false);
    if (err) {
      setError(err);
      return;
    }
    onClose();
    ui.toast('Enlace creado');
  };

  return (
    <Modal
      title={item ? 'Editar enlace' : 'Nuevo enlace'}
      width={860}
      onClose={onClose}
      onSubmit={submit}
      footer={
        <>
          <button type="button" className="btn" onClick={onClose}>
            Cancelar
          </button>
          <button type="submit" className="btn primary" disabled={saving}>
            {item ? <Check size={16} /> : <Plus size={16} />}
            {item ? 'Guardar' : 'Crear enlace'}
          </button>
        </>
      }
    >
      <div className="qr-editor">
        <div className="qr-form">
          <label className="field">
            <span>Destino</span>
            <input
              className={`input${touched && !targetOk ? ' invalid' : ''}`}
              value={target}
              onChange={(e) => setTarget(e.target.value)}
              placeholder="https://… a donde lleva el enlace"
              inputMode="url"
              autoFocus={!item}
              autoComplete="off"
              data-1p-ignore
            />
            {touched && !targetOk ? (
              <em>Escribe un enlace válido, por ejemplo myappcube.com/promo</em>
            ) : item ? (
              <small className="field-hint">Puedes cambiarlo cuando quieras: el enlace corto y el QR no cambian.</small>
            ) : null}
          </label>

          <label className="field">
            <span>Nombre</span>
            <input
              className="input"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              // Si lo dejas vacio se usa el nombre del sitio.
              placeholder={normTarget ? titleFromUrl(normTarget) : 'Promo de diciembre'}
              maxLength={60}
              autoComplete="off"
              data-1p-ignore
            />
          </label>

          <div className="field">
            <span>Enlace corto</span>
            <div className={`code-input${item ? ' locked' : ''}${touched && codeError ? ' invalid' : ''}`}>
              <span className="code-prefix">{short.base.replace(/^https?:\/\//, '')}/</span>
              <input
                value={code}
                onChange={(e) => {
                  setCode(e.target.value.trim());
                  setError(null);
                }}
                readOnly={!!item}
                aria-label="Código del enlace corto"
                maxLength={40}
                autoComplete="off"
                spellCheck={false}
                data-1p-ignore
              />
              {item ? (
                <Lock size={15} className="code-lock" />
              ) : (
                <button
                  type="button"
                  className="icon-btn sm"
                  aria-label="Otro código al azar"
                  title="Otro código al azar"
                  onClick={() => {
                    setCode(randomCode());
                    setError(null);
                  }}
                >
                  <Shuffle size={15} />
                </button>
              )}
            </div>
            {(touched && codeError) || error ? (
              <em>{error ?? codeError}</em>
            ) : (
              <small className="field-hint">
                {item ? 'El código no cambia, así tus QR impresos siguen funcionando.' : 'Elígelo bien: después no se puede cambiar.'}
              </small>
            )}
          </div>

          <div className="field">
            <span>Visibilidad</span>
            <div className="pills" role="radiogroup" aria-label="Visibilidad">
              <button
                type="button"
                role="radio"
                aria-checked={isPublic}
                className={`pill sm${isPublic ? ' on' : ''}`}
                onClick={() => setPublic(true)}
              >
                <Eye size={15} />
                Público
              </button>
              <button
                type="button"
                role="radio"
                aria-checked={!isPublic}
                className={`pill sm${!isPublic ? ' on' : ''}`}
                onClick={() => setPublic(false)}
              >
                <EyeOff size={15} />
                Privado
              </button>
            </div>
            <small className="field-hint">
              {isPublic ? 'Redirige a cualquiera que lo abra o escanee el QR.' : 'No redirige: muestra "Este enlace no está disponible".'}
            </small>
          </div>

          <Choice label="Puntos" options={DOTS} value={qr.dots} onChange={(dots) => set({ dots })} />
          <Choice label="Esquinas" options={CORNERS} value={qr.corners} onChange={(corners) => set({ corners })} />

          <div className="field">
            <span>Color</span>
            <div className="swatches" role="radiogroup" aria-label="Color">
              {COLORS.map((c) => {
                const on = c.color === qr.color && c.color2 === qr.color2;
                return (
                  <button
                    key={c.name}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    aria-label={c.name}
                    title={c.name}
                    className={`swatch${on ? ' on' : ''}`}
                    style={{ background: c.color2 ? `linear-gradient(135deg, ${c.color}, ${c.color2})` : c.color }}
                    onClick={() => set({ color: c.color, color2: c.color2 })}
                  />
                );
              })}
            </div>
          </div>

          <Choice label="Logo en el centro" options={LOGOS} value={qr.logo} onChange={(logo) => set({ logo })} />
            <Choice
              label="Fondo"
              options={[
                { value: 'white', label: 'Blanco' },
                { value: 'transparent', label: 'Transparente' },
              ]}
              value={qr.bg}
              onChange={(bg) => set({ bg })}
            />
        </div>

        <div className="qr-side">
          <QrView data={url} style={qr} size={236} target={normTarget} className="qr-big" />
          <span className="qr-url">{shortLabel(short.base, code)}</span>
          {item ? (
            <div className="qr-actions">
              <button type="button" className="btn sm" onClick={() => downloadQr(url, qr, normTarget, `qr-${code}`, 'png')}>
                <Download size={15} />
                PNG
              </button>
              <button type="button" className="btn sm" onClick={() => downloadQr(url, qr, normTarget, `qr-${code}`, 'svg')}>
                <Download size={15} />
                SVG
              </button>
            </div>
          ) : (
            <small className="field-hint center">Podrás descargarlo cuando crees el enlace.</small>
          )}
        </div>
      </div>
    </Modal>
  );
}

/* ---------- Lista ---------- */

function ShortRow({ item, onEdit }: { item: ShortLink; onEdit: () => void }) {
  const short = useShort();
  const ui = useUI();
  const url = shortUrl(short.base, item.code);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      ui.toast('Enlace copiado');
    } catch {
      ui.toast('No se pudo copiar');
    }
  };

  const remove = async () => {
    const ok = await ui.confirm({
      title: `Borrar "${item.title}"`,
      body: `${shortLabel(short.base, item.code)} y su QR dejarán de funcionar, también los que ya imprimiste. No se puede deshacer.`,
      action: 'Borrar enlace',
    });
    if (ok) await short.remove(item.code);
  };

  return (
    <li className={`short-row${item.public ? '' : ' is-private'}`}>
      <button type="button" className="short-qr" onClick={onEdit} aria-label={`Editar ${item.title}`}>
        <QrView data={url} style={item.qr} size={64} target={item.target} />
      </button>

      <div className="short-main">
        <div className="short-title">
          <span className="trunc">{item.title}</span>
          {!item.public && (
            <span className="private-badge">
              <EyeOff size={12} />
              Privado
            </span>
          )}
        </div>
        <div className="short-url">
          <a href={url} target="_blank" rel="noopener noreferrer" className="trunc">
            {shortLabel(short.base, item.code)}
          </a>
          <button type="button" className="icon-btn xs" aria-label="Copiar enlace corto" title="Copiar" onClick={copy}>
            <Copy size={14} />
          </button>
        </div>
        <a className="short-target" href={item.target} target="_blank" rel="noopener noreferrer" title={item.target}>
          <Favicon url={item.target} title={item.title} size={16} />
          <span className="trunc">{hostOf(item.target)}{new URL(item.target).pathname.replace(/\/$/, '')}</span>
        </a>
      </div>

      <div className="short-clicks" title="Visitas y escaneos">
        <MousePointerClick size={16} />
        <strong>{(item.clicks ?? 0).toLocaleString('es-CO')}</strong>
        <span>{item.clicks === 1 ? 'visita' : 'visitas'}</span>
      </div>

      <button
        type="button"
        className={`switch${item.public ? ' on' : ''}`}
        role="switch"
        aria-checked={item.public}
        aria-label={item.public ? 'Público: toca para hacerlo privado' : 'Privado: toca para hacerlo público'}
        onClick={() => short.update(item.code, { public: !item.public })}
      >
        <span className="switch-track">
          <span className="switch-knob" />
        </span>
        <span className="switch-label">{item.public ? 'Público' : 'Privado'}</span>
      </button>

      <div className="short-actions">
        <button type="button" className="btn sm" onClick={copy}>
          <Copy size={15} />
          Copiar
        </button>
        <Menu
          label={`Opciones de ${item.title}`}
          small
          items={[
            { label: 'Editar', icon: Pencil, onSelect: onEdit },
            { label: 'Descargar QR (PNG)', icon: Download, onSelect: () => downloadQr(url, item.qr, item.target, `qr-${item.code}`, 'png') },
            { label: 'Descargar QR (SVG)', icon: Download, onSelect: () => downloadQr(url, item.qr, item.target, `qr-${item.code}`, 'svg') },
            { label: 'Abrir enlace corto', icon: ExternalLink, onSelect: () => window.open(url, '_blank', 'noopener,noreferrer') },
            { label: 'Borrar', icon: Trash2, danger: true, onSelect: remove },
          ]}
        />
      </div>
    </li>
  );
}

export default function ShortLinksPage() {
  const short = useShort();
  const [editing, setEditing] = useState<ShortLink | 'new' | null>(null);
  const clicks = useMemo(() => short.items.reduce((n, i) => n + (i.clicks ?? 0), 0), [short.items]);

  return (
    <div>
      <header className="page-head">
        <div className="page-title">
          <QrCode size={28} />
          <h1>Enlaces</h1>
          <span className="meta">
            {plural(short.items.length, 'enlace', 'enlaces')}, {plural(clicks, 'visita', 'visitas')}
          </span>
        </div>
        <div className="row">
          <button type="button" className="btn primary" onClick={() => setEditing('new')}>
            <Plus size={16} />
            Nuevo enlace
          </button>
        </div>
      </header>

      {!short.ready ? (
        <ul className="short-list" aria-hidden>
          {[0, 1, 2].map((i) => (
            <li key={i} className="short-row">
              <span className="sk" style={{ width: 64, height: 64, borderRadius: 10 }} />
              <div className="short-main">
                <span className="sk sk-line" style={{ width: '40%' }} />
                <span className="sk sk-line" style={{ width: '28%' }} />
              </div>
            </li>
          ))}
        </ul>
      ) : short.items.length === 0 ? (
        <button type="button" className="empty-row" onClick={() => setEditing('new')}>
          <Plus size={17} />
          Crea tu primer enlace corto con su QR. Si después cambias el destino, el QR sigue sirviendo.
        </button>
      ) : (
        <ul className="short-list">
          {short.items.map((it) => (
            <ShortRow key={it.code} item={it} onEdit={() => setEditing(it)} />
          ))}
        </ul>
      )}

      {editing && (
        <ShortDialog
          key={editing === 'new' ? 'new' : editing.code}
          item={editing === 'new' ? null : editing}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  );
}
