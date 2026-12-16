# Dashboard

Panel personal para organizar accesos por **espacios** (Clipping, Streaming, Finanzas…),
**secciones** (Plataformas, Pagos, Cuentas…) y **accesos** (enlaces con cuenta, nota, etiquetas y subcuentas).

Next.js + Firebase (login con Google y Firestore, plan gratuito). Corre en Docker.

## Arrancar

```bash
docker compose up -d
```

Abre http://localhost:50080

La primera vez tarda uno o dos minutos mientras instala dependencias.

Sin configurar Firebase arranca en **modo local**: funciona completo, pero los datos quedan
solo en ese navegador. Sirve para probarlo.

Para detenerlo: `docker compose down`

## Actualizar

No hay que hacer nada: un segundo contenedor (`app-dashboard-updater`) hace `git pull` cada 5 minutos
y la app aplica los cambios sola. Si el pull trae dependencias nuevas, la app se reinicia sola para instalarlas.

- Para traer los cambios ya: `git pull` en la carpeta, o reinicia `app-dashboard-updater`.
- Para cambiar el intervalo: `PULL_INTERVAL` (en segundos) en `.env`.
- Si cambiaste `.env`: `docker compose up -d`
- El pull automático solo avanza si no hay cambios locales en conflicto. Si editas archivos en la carpeta
  y dejan de llegar actualizaciones, revisa `docker logs app-dashboard-updater`.
- Si vuelves privado el repositorio, el pull automático necesita credenciales y dejará de funcionar tal como está.

## Conectar Firebase (una sola vez)

1. Entra a https://console.firebase.google.com y crea un proyecto (plan Spark, gratis).
2. **Authentication > Sign-in method**: activa **Google**.
3. **Firestore Database**: crea la base de datos en modo producción.
4. **Firestore > Reglas**: pega el contenido de `firestore.rules`, cambia `TU_CORREO@gmail.com`
   por tu correo y publica. Con esa regla cada usuario solo lee lo suyo y solo tu correo puede guardar.
5. **Configuración del proyecto > Tus apps > Web (`</>`)**: registra una app y copia los valores de `firebaseConfig`.
6. Copia `.env.example` como `.env` y pega los valores:

   ```
   FIREBASE_API_KEY=...
   FIREBASE_AUTH_DOMAIN=tu-proyecto.firebaseapp.com
   FIREBASE_PROJECT_ID=tu-proyecto
   FIREBASE_APP_ID=...
   ALLOWED_EMAILS=tu_correo@gmail.com
   ```

7. Reinicia: `docker compose up -d --force-recreate`

`ALLOWED_EMAILS` bloquea la entrada en la pantalla; la regla de Firestore es la que protege los datos.
Usa las dos.

El archivo `.env` no se sube al repositorio.

## Cómo se usa

- **Espacios**: se crean con el `+` de la barra lateral. Se reordenan arrastrando.
- **Secciones**: botón "Nueva sección" dentro de un espacio. Aparecen como submenú en la barra lateral.
- **Accesos**: botón "Acceso" en cada sección, o "Importar enlaces" en el menú `···` para pegar varios a la vez.
  Se reordenan arrastrando.
- **Subcuentas**: menú `···` de un acceso > "Agregar subcuenta".
- **Dónde paga**: al editar un acceso puedes enlazarlo con el acceso donde te pagan.
- **Abrir todo**: abre todas las pestañas de una sección o de un espacio. La primera vez el navegador
  pedirá permitir ventanas emergentes para este sitio.
- **Buscar**: `Ctrl + K` busca en todos los espacios.
- Todo borrado pide confirmación e indica qué más se borra.

No guardes contraseñas en las notas: el dashboard guarda enlaces y nombres de cuenta, no credenciales.

## Publicar en Vercel (opcional)

Importa el repositorio en Vercel y agrega las mismas variables de `.env` en
**Settings > Environment Variables**. Luego agrega el dominio de Vercel en
**Firebase > Authentication > Settings > Authorized domains**.

## Desarrollo sin Docker

```bash
npm install
npm run dev
```

## Datos en Firestore

```
users/{uid}/spaces/{id}    name, color, order
users/{uid}/sections/{id}  spaceId, name, order
users/{uid}/links/{id}     spaceId, sectionId, parentId, title, url, account, note, tags, payoutId, favorite, order, lastOpenedAt
```
