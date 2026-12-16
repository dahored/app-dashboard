export type Space = {
  id: string;
  name: string;
  color: string;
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
  payoutId: string | null;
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
  '#f5f5f5',
  '#ff6b4a',
  '#ffb020',
  '#b6e34b',
  '#3ddc97',
  '#38bdf8',
  '#8b8cf8',
  '#f472b6',
];
