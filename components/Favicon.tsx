'use client';

import { useState } from 'react';
import { faviconOf } from '@/lib/util';

export function Favicon({ url, title, size = 28 }: { url: string; title: string; size?: number }) {
  const [broken, setBroken] = useState(false);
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
      className="favicon"
      src={faviconOf(url)}
      alt=""
      width={size}
      height={size}
      loading="lazy"
      draggable={false}
      onError={() => setBroken(true)}
    />
  );
}
