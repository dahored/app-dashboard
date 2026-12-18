import { Globe, House, Monitor } from 'lucide-react';
import { PLACE_HINT, PLACE_LABEL, type Place } from '@/lib/util';
import { useT } from '@/lib/i18n';

const ICON = { device: Monitor, lan: House, remote: Globe } as const;

/** Etiqueta Local / Red local / Remoto de una direccion. */
export function PlaceBadge({ place }: { place: Place }) {
  const Icon = ICON[place];
  const t = useT();
  return (
    <span className={`local-badge ${place}`} title={t(PLACE_HINT[place])}>
      <Icon size={12} />
      {t(PLACE_LABEL[place])}
    </span>
  );
}
