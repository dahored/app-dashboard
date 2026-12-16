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
  order: number;
};

export type LinkItem = {
  id: string;
  spaceId: string;
  sectionId: string;
  /** Si tiene valor, este acceso es una subcuenta de otro acceso. */
  parentId: string | null;
  title: string;
  url: string;
  account: string;
  note: string;
  tags: string[];
  /** Acceso (normalmente de una seccion de pagos) donde pagan este. */
  /** Antiguo "Donde paga" (un solo acceso). Se lee como un enlace mas; ya no se escribe. */
  payoutId: string | null;
  /** Otros accesos relacionados (por ejemplo Clipea con Whop). Se muestran en ambos lados. */
  linkedIds?: string[];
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
