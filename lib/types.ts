export type Space = {
  id: string;
  name: string;
  color: string;
  /** Clave de SPACE_ICONS. Los espacios antiguos no la tienen. */
  icon?: string;
  order: number;
  createdAt: number;
};

export type Section = {
  id: string;
  spaceId: string;
  name: string;
  /** Clave de SPACE_ICONS; si falta se deduce del nombre. */
  icon?: string;
  order: number;
};

export type RelKind = 'pagos' | 'redes' | 'cuenta' | 'herramienta' | 'trabajo' | 'otro';

export type Relation = {
  to: string;
  kind: RelKind;
  /** Solo en memoria: 'in' si el enlace esta guardado en el otro acceso. No se guarda. */
  dir?: 'in' | 'out';
};

export type LinkItem = {
  id: string;
  spaceId: string;
  sectionId: string;
  /** Si tiene valor, este acceso es una subcuenta de otro acceso. */
  parentId: string | null;
  title: string;
  /** Direccion principal: la que abre la tarjeta. */
  url: string;
  /** Otras direcciones de la misma app (por ejemplo local y remota). */
  alts?: string[];
  account: string;
  note: string;
  tags: string[];
  /** Acceso (normalmente de una seccion de pagos) donde pagan este. */
  /** Antiguo "Donde paga" (un solo acceso). Se lee como un enlace mas; ya no se escribe. */
  payoutId: string | null;
  /** Formato anterior de enlaces (todos de tipo pagos). Se lee, ya no se escribe. */
  linkedIds?: string[];
  /** Enlaces con otras apps y su tipo. Se muestran en ambos lados. */
  relations?: Relation[];
  /** Con que se creo la cuenta (Google + correo, telefono...). Nunca contrasenas. */
  signup?: { method: string; id: string } | null;
  favorite: boolean;
  order: number;
  lastOpenedAt: number | null;
  createdAt: number;
};

export type FirebaseConfig = {
  apiKey: string;
  authDomain: string;
  projectId: string;
  appId: string;
};

export type Col = 'spaces' | 'sections' | 'links';

export const SPACE_COLORS = [
  '#f5437f',
  '#f97316',
  '#f59e0b',
  '#22c55e',
  '#14b8a6',
  '#3b82f6',
  '#7c5cf6',
  '#d946ef',
];
