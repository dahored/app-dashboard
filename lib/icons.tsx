import {
  Banknote,
  BookOpen,
  Bot,
  Briefcase,
  Camera,
  Clapperboard,
  Code2,
  CreditCard,
  Folder,
  Gamepad2,
  Globe,
  Heart,
  Home,
  LayoutGrid,
  Mic,
  Music,
  Plane,
  Radio,
  Rocket,
  Scissors,
  Share2,
  ShoppingBag,
  Star,
  Trophy,
  Users,
  Video,
  Wallet,
  Wrench,
  type LucideIcon,
} from 'lucide-react';

/** Iconos que se pueden elegir para un espacio. La clave es lo que se guarda. */
export const SPACE_ICONS: Record<string, LucideIcon> = {
  folder: Folder,
  scissors: Scissors,
  radio: Radio,
  video: Video,
  clapperboard: Clapperboard,
  gamepad: Gamepad2,
  mic: Mic,
  music: Music,
  camera: Camera,
  rocket: Rocket,
  code: Code2,
  bot: Bot,
  wallet: Wallet,
  banknote: Banknote,
  card: CreditCard,
  bag: ShoppingBag,
  briefcase: Briefcase,
  users: Users,
  globe: Globe,
  plane: Plane,
  home: Home,
  book: BookOpen,
  wrench: Wrench,
  star: Star,
  trophy: Trophy,
  heart: Heart,
  grid: LayoutGrid,
};

export function SpaceIcon({ icon, size = 16 }: { icon?: string; size?: number }) {
  const Icon = SPACE_ICONS[icon ?? ''] ?? Folder;
  return <Icon size={size} className="sp-icon" aria-hidden />;
}

const norm = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '');

/** Icono sugerido para un espacio nuevo segun su nombre. */
export function guessSpaceIcon(name: string): string {
  const n = norm(name);
  const rules: [RegExp, string][] = [
    [/clip/, 'scissors'],
    [/stream|directo|live/, 'radio'],
    [/finan|pago|banco|dinero|plata/, 'wallet'],
    [/proyecto|app|dev|codigo/, 'rocket'],
    [/juego|gaming|game/, 'gamepad'],
    [/video|youtube/, 'video'],
    [/viaje/, 'plane'],
    [/tienda|shop/, 'bag'],
    [/trabajo|work|cliente/, 'briefcase'],
    [/red|social|cuenta/, 'users'],
    [/herramienta|tool/, 'wrench'],
  ];
  return rules.find(([re]) => re.test(n))?.[1] ?? 'folder';
}

/** Icono de una seccion segun su nombre (no se guarda, se deduce). */
export function sectionIcon(name: string): LucideIcon {
  const n = norm(name);
  if (/pago|cobro|banco|finan|dinero/.test(n)) return Wallet;
  if (/red|social/.test(n)) return Share2;
  if (/cuenta|perfil|usuario/.test(n)) return Users;
  if (/herramienta|tool|util/.test(n)) return Wrench;
  if (/app|proyecto/.test(n)) return Rocket;
  if (/panel|dashboard|analit/.test(n)) return LayoutGrid;
  if (/video|clip/.test(n)) return Clapperboard;
  return Globe;
}
