'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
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
  Upload,
} from 'lucide-react';
import { Favicon } from '@/components/Favicon';
import { Menu } from '@/components/Menu';
import { Modal } from '@/components/Modal';
import { Spinner } from '@/components/Loading';
import { downloadQr, QrView, readLogo } from '@/components/QrCode';
import { useUI } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { useT } from '@/lib/i18n';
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

/** Luminancia relativa (0 negro, 1 blanco), para avisar si el QR quedara muy claro. */
function luminance(hex: string): number {
  const n = parseInt(hex.replace('#', ''), 16);
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
}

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
  const t = useT();
  return (
    <div className="field">
      <span>{t(label)}</span>
      <div className="pills" role="radiogroup" aria-label={t(label)}>
        {options.map((o) => (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={o.value === value}
            className={`pill sm${o.value === value ? ' on' : ''}`}
            onClick={() => onChange(o.value)}
          >
            {t(o.label)}
          </button>
        ))}
      </div>
    </div>
  );
}

/* ---------- Crear / editar ---------- */

function ShortDialog({ item, onClose }: { item: ShortLink | null; onClose: () => void }) {
  const short = useShort();
  const t = useT();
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
  const customColor = !COLORS.some((c) => c.color === qr.color && c.color2 === qr.color2);
  const tooLight = [qr.color, qr.color2].some((c) => c && luminance(c) > 0.55);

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
      ui.toast(t(item.target !== normTarget ? 'Destino actualizado. El QR sigue siendo el mismo.' : 'Enlace guardado'));
      return;
    }
    const err = await short.create({ ...fields, code });
    setSaving(false);
    if (err) {
      setError(err);
      return;
    }
    onClose();
    ui.toast(t('Enlace creado'));
  };

  return (
    <Modal
      title={t(item ? 'Editar enlace' : 'Nuevo enlace')}
      width={860}
      onClose={onClose}
      onSubmit={submit}
      footer={
        <>
          <button type="button" className="btn" onClick={onClose} disabled={saving}>
            {t('Cancelar')}
          </button>
          <button type="submit" className="btn primary" disabled={saving} aria-busy={saving}>
            {saving ? <Spinner size={16} /> : item ? <Check size={16} /> : <Plus size={16} />}
            {t(item ? 'Guardar' : 'Crear enlace')}
          </button>
        </>
      }
    >
      <div className="qr-editor">
        <div className="qr-form">
          <label className="field">
            <span>{t('Destino')}</span>
            <input
              className={`input${touched && !targetOk ? ' invalid' : ''}`}
              value={target}
              onChange={(e) => setTarget(e.target.value)}
              placeholder={t('https://… a donde lleva el enlace')}
              inputMode="url"
              autoFocus={!item}
              autoComplete="off"
              data-1p-ignore
            />
            {touched && !targetOk ? (
              <em>{t('Escribe un enlace válido, por ejemplo myappcube.com/promo')}</em>
            ) : item ? (
              <small className="field-hint">{t('Puedes cambiarlo cuando quieras: el enlace corto y el QR no cambian.')}</small>
            ) : null}
          </label>

          <label className="field">
            <span>{t('Nombre')}</span>
            <input
              className="input"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              // Si lo dejas vacio se usa el nombre del sitio.
              placeholder={normTarget ? titleFromUrl(normTarget) : t('Promo de diciembre')}
              maxLength={60}
              autoComplete="off"
              data-1p-ignore
            />
          </label>

          <div className="field">
            <span>{t('Enlace corto')}</span>
            <div className={`code-input${item ? ' locked' : ''}${touched && codeError ? ' invalid' : ''}`}>
              <span className="code-prefix">{short.base.replace(/^https?:\/\//, '')}/</span>
              <input
                value={code}
                onChange={(e) => {
                  setCode(e.target.value.trim());
                  setError(null);
                }}
                readOnly={!!item}
                aria-label={t('Código del enlace corto')}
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
                  aria-label={t('Otro código al azar')}
                  title={t('Otro código al azar')}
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
              <em>{t(error ?? codeError ?? '')}</em>
            ) : (
              <small className="field-hint">
                {t(item ? 'El código no cambia, así tus QR impresos siguen funcionando.' : 'Elígelo bien: después no se puede cambiar.')}
              </small>
            )}
          </div>

          <div className="field">
            <span>{t('Visibilidad')}</span>
            <div className="pills" role="radiogroup" aria-label={t('Visibilidad')}>
              <button
                type="button"
                role="radio"
                aria-checked={isPublic}
                className={`pill sm${isPublic ? ' on' : ''}`}
                onClick={() => setPublic(true)}
              >
                <Eye size={15} />
                {t('Público')}
              </button>
              <button
                type="button"
                role="radio"
                aria-checked={!isPublic}
                className={`pill sm${!isPublic ? ' on' : ''}`}
                onClick={() => setPublic(false)}
              >
                <EyeOff size={15} />
                {t('Privado')}
              </button>
            </div>
            <small className="field-hint">
              {t(isPublic ? 'Redirige a cualquiera que lo abra o escanee el QR.' : 'No redirige: muestra "Este enlace no está disponible".')}
            </small>
          </div>

          <Choice label="Puntos" options={DOTS} value={qr.dots} onChange={(dots) => set({ dots })} />
          <Choice label="Esquinas" options={CORNERS} value={qr.corners} onChange={(corners) => set({ corners })} />

          <div className="field">
            <span>{t('Color')}</span>
            <div className="swatches" role="radiogroup" aria-label={t('Color')}>
              {COLORS.map((c) => {
                const on = c.color === qr.color && c.color2 === qr.color2;
                return (
                  <button
                    key={c.name}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    aria-label={t(c.name)}
                    title={t(c.name)}
                    className={`swatch${on ? ' on' : ''}`}
                    style={{ background: c.color2 ? `linear-gradient(135deg, ${c.color}, ${c.color2})` : c.color }}
                    onClick={() => set({ color: c.color, color2: c.color2 })}
                  />
                );
              })}
              {/* Color libre: abre el selector del sistema. */}
              <label
                className={`swatch custom${customColor ? ' on' : ''}`}
                title={t('Color personalizado')}
                style={customColor ? { background: qr.color2 ? `linear-gradient(135deg, ${qr.color}, ${qr.color2})` : qr.color } : undefined}
              >
                <input
                  type="color"
                  value={qr.color}
                  aria-label={t('Color personalizado')}
                  onChange={(e) => set({ color: e.target.value })}
                />
              </label>
            </div>
            <div className="color-extra">
              <label className="check">
                <input
                  type="checkbox"
                  checked={!!qr.color2}
                  onChange={(e) => set({ color2: e.target.checked ? '#be185d' : null })}
                />
                {t('Degradado')}
              </label>
              {qr.color2 && (
                <label className="color-input" title={t('Segundo color')}>
                  <input type="color" value={qr.color2} onChange={(e) => set({ color2: e.target.value })} />
                  <span>{qr.color2}</span>
                </label>
              )}
            </div>
            {tooLight && <small className="field-hint warn">{t('Un color tan claro puede no leerse bien al escanear.')}</small>}
          </div>

          <div className="field">
            <span>{t('Logo en el centro')}</span>
            <div className="pills" role="radiogroup" aria-label={t('Logo en el centro')}>
              {LOGOS.map((o) => (
                <button
                  key={o.value}
                  type="button"
                  role="radio"
                  aria-checked={o.value === qr.logo}
                  className={`pill sm${o.value === qr.logo ? ' on' : ''}`}
                  onClick={() => set({ logo: o.value })}
                >
                  {t(o.label)}
                </button>
              ))}
              <label className={`pill sm${qr.logo === 'custom' ? ' on' : ''}`} role="radio" aria-checked={qr.logo === 'custom'}>
                {qr.logo === 'custom' && qr.logoData ? (
                  <img src={qr.logoData} alt="" className="pill-logo" />
                ) : (
                  <Upload size={15} />
                )}
                {t(qr.logoData ? 'Tu logo' : 'Subir logo')}
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/svg+xml,image/webp"
                  className="visually-hidden"
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    e.target.value = '';
                    if (!f) {
                      if (qr.logoData) set({ logo: 'custom' });
                      return;
                    }
                    try {
                      set({ logo: 'custom', logoData: await readLogo(f) });
                    } catch {
                      ui.toast(t('No se pudo leer esa imagen'));
                    }
                  }}
                  onClick={(e) => {
                    // Si ya hay un logo, el primer clic solo lo vuelve a elegir.
                    if (qr.logoData && qr.logo !== 'custom') {
                      e.preventDefault();
                      set({ logo: 'custom' });
                    }
                  }}
                />
              </label>
            </div>
          </div>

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
              <button
                type="button"
                className="btn sm wide"
                onClick={() => downloadQr(url, qr, normTarget, `qr-${code}`, 'png-clear')}
              >
                <Download size={15} />
                {t('PNG transparente')}
              </button>
            </div>
          ) : (
            <small className="field-hint center">{t('Podrás descargarlo cuando crees el enlace.')}</small>
          )}
        </div>
      </div>
    </Modal>
  );
}

/* ---------- Lista ---------- */

function ShortRow({ item, onEdit }: { item: ShortLink; onEdit: () => void }) {
  const short = useShort();
  const t = useT();
  const ui = useUI();
  const url = shortUrl(short.base, item.code);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      ui.toast(t('Enlace copiado'));
    } catch {
      ui.toast(t('No se pudo copiar'));
    }
  };

  const remove = async () => {
    const ok = await ui.confirm({
      title: t('Borrar "{name}"', { name: item.title }),
      body: t('{link} y su QR dejarán de funcionar, también los que ya imprimiste. No se puede deshacer.', { link: shortLabel(short.base, item.code) }),
      action: t('Borrar enlace'),
    });
    if (ok) await short.remove(item.code);
  };

  return (
    <li className={`short-row${item.public ? '' : ' is-private'}`}>
      <button type="button" className="short-qr" onClick={onEdit} aria-label={t('Editar {name}', { name: item.title })}>
        <QrView data={url} style={item.qr} size={64} target={item.target} />
      </button>

      <div className="short-main">
        <div className="short-title">
          <span className="trunc">{item.title}</span>
          {!item.public && (
            <span className="private-badge">
              <EyeOff size={12} />
              {t('Privado')}
            </span>
          )}
        </div>
        <div className="short-url">
          <a href={url} target="_blank" rel="noopener noreferrer" className="trunc">
            {shortLabel(short.base, item.code)}
          </a>
          <button type="button" className="icon-btn xs" aria-label={t('Copiar enlace corto')} title={t('Copiar')} onClick={copy}>
            <Copy size={14} />
          </button>
        </div>
        <a className="short-target" href={item.target} target="_blank" rel="noopener noreferrer" title={item.target}>
          <Favicon url={item.target} title={item.title} size={16} />
          <span className="trunc">{hostOf(item.target)}{new URL(item.target).pathname.replace(/\/$/, '')}</span>
        </a>
      </div>

      <div className="short-clicks" title={t('Visitas y escaneos')}>
        <MousePointerClick size={16} />
        <strong>{(item.clicks ?? 0).toLocaleString('es-CO')}</strong>
        <span>{t(item.clicks === 1 ? 'visita' : 'visitas')}</span>
      </div>

      <button
        type="button"
        className={`switch${item.public ? ' on' : ''}`}
        role="switch"
        aria-checked={item.public}
        aria-label={t(item.public ? 'Público: toca para hacerlo privado' : 'Privado: toca para hacerlo público')}
        onClick={() => short.update(item.code, { public: !item.public })}
      >
        <span className="switch-track">
          <span className="switch-knob" />
        </span>
        <span className="switch-label">{t(item.public ? 'Público' : 'Privado')}</span>
      </button>

      <div className="short-actions">
        <button type="button" className="btn sm" onClick={copy}>
          <Copy size={15} />
          {t('Copiar')}
        </button>
        <Menu
          label={t('Opciones de {name}', { name: item.title })}
          small
          items={[
            { label: t('Editar'), icon: Pencil, onSelect: onEdit },
            { label: t('Descargar QR (PNG)'), icon: Download, onSelect: () => downloadQr(url, item.qr, item.target, `qr-${item.code}`, 'png') },
            {
              label: t('Descargar QR (PNG transparente)'),
              icon: Download,
              onSelect: () => downloadQr(url, item.qr, item.target, `qr-${item.code}`, 'png-clear'),
            },
            { label: t('Descargar QR (SVG)'), icon: Download, onSelect: () => downloadQr(url, item.qr, item.target, `qr-${item.code}`, 'svg') },
            { label: t('Abrir enlace corto'), icon: ExternalLink, onSelect: () => window.open(url, '_blank', 'noopener,noreferrer') },
            { label: t('Borrar'), icon: Trash2, danger: true, onSelect: remove },
          ]}
        />
      </div>
    </li>
  );
}

export default function ShortLinksPage() {
  const short = useShort();
  const t = useT();
  const { canShorten } = useAuth();
  const router = useRouter();
  const [editing, setEditing] = useState<ShortLink | 'new' | null>(null);
  const clicks = useMemo(() => short.items.reduce((n, i) => n + (i.clicks ?? 0), 0), [short.items]);

  // Guardia: quien no administra enlaces no entra a esta ruta ni escribiendo la URL.
  // (Los datos ya estan protegidos por las reglas de Firestore; esto evita la pantalla.)
  useEffect(() => {
    if (!canShorten) router.replace('/');
  }, [canShorten, router]);
  if (!canShorten) return null;

  return (
    <div>
      <header className="page-head">
        <div className="page-title">
          <QrCode size={28} />
          <h1>{t('Enlaces')}</h1>
          <span className="meta">
            {plural(short.items.length, 'enlace', 'enlaces')}, {plural(clicks, 'visita', 'visitas')}
          </span>
        </div>
        <div className="row">
          <button type="button" className="btn primary" onClick={() => setEditing('new')}>
            <Plus size={16} />
            {t('Nuevo enlace')}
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
          {t('Crea tu primer enlace corto con su QR. Si después cambias el destino, el QR sigue sirviendo.')}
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
