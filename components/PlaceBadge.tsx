import { Globe, House, Monitor } from 'lucide-react';
import { PLACE_HINT, PLACE_LABEL, type Place } from '@/lib/util';

const ICON = { device: Monitor, lan: House, remote: Globe } as const;

/** Etiqueta Local / Red local / Remoto de una direccion. */
export function PlaceBadge({ place }: { place: Place }) {
  const Icon = ICON[place];
  return (
    <span className={`local-badge ${place}`} title={PLACE_HINT[place]}>
      <Icon size={12} />
      {PLACE_LABEL[place]}
    </span>
  );
}
