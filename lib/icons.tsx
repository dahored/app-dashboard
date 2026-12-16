import {
  BarChart3,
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
  Link2,
  Mail,
  Monitor,
  LayoutGrid,
  Mic,
  Music,
  Plane,
  Radio,
  Rocket,
  Scissors,
  Server,
  Share2,
  ShieldCheck,
  ShoppingBag,
  Smartphone,
  Sparkles,
  Star,
  Trophy,
  Users,
  Video,
  Wallet,
  Wrench,
  type LucideIcon,
} from 'lucide-react';

/** Iconos que se pueden elegir para un espacio o una seccion. La clave es lo que se guarda.
 *  Son 36 para que la cuadricula quede en 4 filas de 9. */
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
  share: Share2,
  sparkles: Sparkles,
  monitor: Monitor,
  server: Server,
  smartphone: Smartphone,
  mail: Mail,
  shield: ShieldCheck,
  chart: BarChart3,
  link: Link2,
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

/** Icono sugerido para una seccion segun su nombre. */
export function guessSectionIcon(name: string): string {
  const n = norm(name);
  const rules: [RegExp, string][] = [
    [/pago|cobro|banco|finan|dinero/, 'wallet'],
    [/red|social/, 'share'],
    [/cuenta|perfil|usuario/, 'users'],
    [/herramienta|tool|util/, 'wrench'],
    [/app|proyecto/, 'rocket'],
    [/panel|dashboard|analit/, 'grid'],
    [/video|clip/, 'clapperboard'],
    [/\bia\b|\bai\b|inteligencia|bot/, 'sparkles'],
    [/local|servidor|server/, 'server'],
    [/correo|mail/, 'mail'],
    [/estadistica|metrica/, 'chart'],
  ];
  return rules.find(([re]) => re.test(n))?.[1] ?? 'globe';
}

/** Icono de una seccion: el que elegiste o, si no hay, uno segun su nombre. */
export function sectionIcon(section: { name: string; icon?: string }): LucideIcon {
  return SPACE_ICONS[section.icon || guessSectionIcon(section.name)] ?? Globe;
}
