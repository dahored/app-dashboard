'use client';

import { useEffect, useRef, useState } from 'react';
import { faviconOf } from '@/lib/util';

export function Favicon({ url, title, size = 28 }: { url: string; title: string; size?: number }) {
  const [broken, setBroken] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const img = useRef<HTMLImageElement>(null);

  // Si la imagen ya estaba en cache, puede terminar antes de que React escuche onLoad.
  useEffect(() => {
    setLoaded(false);
    setBroken(false);
    if (img.current?.complete && img.current.naturalWidth > 0) setLoaded(true);
  }, [url]);
  if (broken) {
    return (
      <span className="favicon letter" style={{ width: size, height: size, fontSize: size * 0.46 }} aria-hidden>
        {title.trim().charAt(0).toUpperCase() || '?'}
      </span>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      ref={img}
      className={`favicon${loaded ? '' : ' is-loading'}`}
      src={faviconOf(url)}
      alt=""
      width={size}
      height={size}
      loading="lazy"
      draggable={false}
      onLoad={() => setLoaded(true)}
      onError={() => setBroken(true)}
    />
  );
}
