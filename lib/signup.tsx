import { AtSign, Mail, Phone } from 'lucide-react';
import { Favicon } from '@/components/Favicon';

/** Con que se creo la cuenta de un acceso. Solo el metodo y el dato, nunca la contrasena. */
export type SignupMethod =
  | 'google'
  | 'apple'
  | 'microsoft'
  | 'discord'
  | 'x'
  | 'tiktok'
  | 'github'
  | 'email'
  | 'phone'
  | 'other';

export type Signup = { method: SignupMethod; id: string };

export const SIGNUP_METHODS: { id: SignupMethod; label: string; site?: string; placeholder: string }[] = [
  { id: 'google', label: 'Google', site: 'https://google.com', placeholder: 'tu.correo@gmail.com' },
  { id: 'email', label: 'Correo', placeholder: 'correo@ejemplo.com' },
  { id: 'apple', label: 'Apple', site: 'https://apple.com', placeholder: 'Apple ID' },
  { id: 'microsoft', label: 'Microsoft', site: 'https://microsoft.com', placeholder: 'correo@outlook.com' },
  { id: 'discord', label: 'Discord', site: 'https://discord.com', placeholder: 'usuario de Discord' },
  { id: 'x', label: 'X', site: 'https://x.com', placeholder: '@usuario' },
  { id: 'tiktok', label: 'TikTok', site: 'https://tiktok.com', placeholder: '@usuario' },
  { id: 'github', label: 'GitHub', site: 'https://github.com', placeholder: 'usuario' },
  { id: 'phone', label: 'Teléfono', placeholder: '+57 300 000 0000' },
  { id: 'other', label: 'Otro', placeholder: 'Cuenta o usuario' },
];

export const signupMethod = (id: string) => SIGNUP_METHODS.find((m) => m.id === id) ?? SIGNUP_METHODS[SIGNUP_METHODS.length - 1];

export function SignupIcon({ method, size = 18 }: { method: SignupMethod; size?: number }) {
  const m = signupMethod(method);
  if (m.site) return <Favicon url={m.site} title={m.label} size={size} />;
  const Icon = method === 'phone' ? Phone : method === 'email' ? Mail : AtSign;
  return <Icon size={size - 2} className="signup-icon" />;
}
