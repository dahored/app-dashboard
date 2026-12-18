import type { Metadata, Viewport } from 'next';
import '@fontsource-variable/figtree';
import '@fontsource-variable/bricolage-grotesque';
import { AuthProvider } from '@/lib/auth';
import { cookies, headers } from 'next/headers';
import { I18nProvider } from '@/lib/i18n';
import { LANG_COOKIE, pickLang } from '@/lib/tr';
import type { FirebaseConfig } from '@/lib/types';
import './globals.css';

export const metadata: Metadata = {
  title: 'Cubby',
  description: 'Cubby: tus pestañas, cuentas y pagos, cada cosa en su lugar.',
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { colorScheme: 'light dark' };

const themeScript = `try{var t=localStorage.getItem('app-dashboard:theme');if(t==='dark')document.documentElement.dataset.theme='dark'}catch(e){}`;

// La configuracion se lee al arrancar el servidor (no al compilar),
// asi basta con editar .env y reiniciar el contenedor.
export const dynamic = 'force-dynamic';

function readConfig(): FirebaseConfig | null {
  const { FIREBASE_API_KEY, FIREBASE_AUTH_DOMAIN, FIREBASE_PROJECT_ID, FIREBASE_APP_ID } = process.env;
  if (!FIREBASE_API_KEY || !FIREBASE_PROJECT_ID) return null;
  return {
    apiKey: FIREBASE_API_KEY,
    authDomain: FIREBASE_AUTH_DOMAIN || `${FIREBASE_PROJECT_ID}.firebaseapp.com`,
    projectId: FIREBASE_PROJECT_ID,
    appId: FIREBASE_APP_ID ?? '',
  };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // "*" o vacio: cualquiera entra con su cuenta de Google y ve solo lo suyo.
  const emails = (v: string | undefined) =>
    (v ?? '')
      .split(',')
      .map((e) => e.trim().toLowerCase())
      .filter((e) => e && e !== '*');
  const allowed = emails(process.env.ALLOWED_EMAILS);
  const lang = pickLang((await cookies()).get(LANG_COOKIE)?.value, (await headers()).get('accept-language'));
  return (
    <html lang={lang} suppressHydrationWarning>
      <body>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <I18nProvider initial={lang}>
        <AuthProvider
          config={readConfig()}
          allowedEmails={allowed}
          shortAdmins={emails(process.env.SHORT_ADMINS)}
          shortBase={(process.env.SHORT_BASE_URL || 'https://go.myappcube.com').replace(/\/+$/, '')}
        >
          {children}
        </AuthProvider>
        </I18nProvider>
      </body>
    </html>
  );
}
