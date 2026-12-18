'use client';

import { useEffect, useRef } from 'react';
import type { Options } from 'qr-code-styling';
import type { QrStyle } from '@/lib/short';
import { faviconOf } from '@/lib/util';

/** Si el logo no carga (sitio sin icono), el QR sale sin logo en vez de romperse. */
const logoCache = new Map<string, Promise<string | null>>();
function loadLogo(src: string): Promise<string | null> {
  if (!logoCache.has(src)) {
    logoCache.set(
      src,
      new Promise((resolve) => {
        const img = new Image();
        img.onload = () => resolve(img.naturalWidth > 8 ? src : null);
        img.onerror = () => resolve(null);
        img.src = src;
      }),
    );
  }
  return logoCache.get(src)!;
}

async function buildOptions(data: string, style: QrStyle, size: number, target: string): Promise<Options> {
  const src =
    style.logo === 'site' && target
      ? faviconOf(target)
      : style.logo === 'cubby'
        ? '/cubby-logo.svg'
        : style.logo === 'custom' && style.logoData
          ? style.logoData
          : null;
  const image = src ? await loadLogo(src) : null;
  const fill = style.color2
    ? {
        gradient: {
          type: 'linear' as const,
          rotation: Math.PI / 4,
          colorStops: [
            { offset: 0, color: style.color },
            { offset: 1, color: style.color2 },
          ],
        },
      }
    : { color: style.color };
  return {
    type: 'svg',
    width: size,
    height: size,
    data,
    margin: Math.round(size * 0.04),
    image: image ?? undefined,
    // Con logo en el centro se usa la correccion de errores mas alta, para que siga leyendose.
    qrOptions: { errorCorrectionLevel: image ? 'H' : 'Q' },
    imageOptions: { hideBackgroundDots: true, imageSize: 0.32, margin: Math.round(size * 0.012), crossOrigin: 'anonymous' },
    dotsOptions: { type: style.dots, ...fill },
    cornersSquareOptions: { type: style.corners, ...fill },
    cornersDotOptions: { type: style.corners === 'square' ? 'square' : 'dot', color: style.color2 ?? style.color },
    backgroundOptions: { color: style.bg === 'white' ? '#ffffff' : 'transparent' },
  };
}

/** Vista del QR con estilo. Se vuelve a dibujar cuando cambian el enlace o el estilo. */
export function QrView({
  data,
  style,
  size,
  target,
  className,
}: {
  data: string;
  style: QrStyle;
  size: number;
  target: string;
  className?: string;
}) {
  const box = useRef<HTMLDivElement>(null);
  const key = JSON.stringify([data, style, size, target]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const [{ default: QRCodeStyling }, opts] = await Promise.all([
        import('qr-code-styling'),
        // Se dibuja grande y se escala: a pocos pixeles la libreria redondea los puntos y el QR se encoge.
        buildOptions(data, style, Math.max(size, 320), target),
      ]);
      if (cancelled || !box.current) return;
      const qr = new QRCodeStyling(opts);
      box.current.replaceChildren();
      qr.append(box.current);
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return (
    <div
      ref={box}
      className={`qr-view${style.bg === 'transparent' ? ' clear' : ''}${className ? ` ${className}` : ''}`}
      style={{ width: size, height: size }}
      role="img"
      aria-label={`Código QR de ${data}`}
    />
  );
}

export type QrFormat = 'png' | 'png-clear' | 'svg';

/** Descarga el QR en alta calidad: PNG de 1200 px (con fondo o transparente) o SVG. */
export async function downloadQr(data: string, style: QrStyle, target: string, name: string, format: QrFormat) {
  const { default: QRCodeStyling } = await import('qr-code-styling');
  const opts = await buildOptions(data, format === 'png-clear' ? { ...style, bg: 'transparent' } : style, 1200, target);
  const qr = new QRCodeStyling({ ...opts, type: format === 'svg' ? 'svg' : 'canvas' });
  await qr.download({ name: format === 'png-clear' ? `${name}-transparente` : name, extension: format === 'svg' ? 'svg' : 'png' });
}

/** Reduce una imagen subida a un PNG de 256 px para guardarla como logo del QR. */
export function readLogo(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const max = 256;
      const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
      const c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(img.naturalWidth * k));
      c.height = Math.max(1, Math.round(img.naturalHeight * k));
      c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      resolve(c.toDataURL('image/png'));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('bad image'));
    };
    img.src = url;
  });
}
