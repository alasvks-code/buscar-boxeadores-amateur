# Desplegar «Buscar Boxeadores Amateur» en Vercel

Nombre mantenido: **Buscar Boxeadores Amateur**. Nada se ha subido aún:
este paquete está listo para subir a GitHub e importar en Vercel.
No hay credenciales en el código: las claves van en variables de Vercel.

## 1. Crear el repositorio en GitHub (Vanesa, a tu nombre)

1. En GitHub: **+ → New repository**.
2. Nombre: `buscar-boxeadores-amateur`. Déjalo **sin** README, sin .gitignore
   y sin licencia (este paquete ya trae los archivos).
3. Crea el repositorio vacío y copia su URL, por ejemplo:
   `https://github.com/TU-USUARIO/buscar-boxeadores-amateur.git`

## 2. Subir este código al repositorio

Desde la carpeta de este proyecto, en un terminal:

```bash
git remote add origin https://github.com/TU-USUARIO/buscar-boxeadores-amateur.git
git branch -M main
git push -u origin main
```

Sustituye `TU-USUARIO` por tu usuario de GitHub. GitHub te pedirá
iniciar sesión (o un token); nunca compartas tu contraseña.

## 3. Importarlo en Vercel

1. En Vercel (tu panel, ámbito «Vane»): **Add New → Project → Import**
   y elige el repositorio `buscar-boxeadores-amateur`.
2. Vercel detecta el `vercel.json` de la raíz: la web es `web/` y la API
   es `api/`. Deja los valores que propone; no toques Build Command
   ni Output Directory.
3. **Base de datos Turso:** en el proyecto, **Storage → Add → Turso**
   (Marketplace) → Create. Vercel crea la base y añade solas las
   variables `TURSO_DATABASE_URL` y `TURSO_AUTH_TOKEN`.
   (Sin Turso, los anuncios se perderían: en Vercel el disco es efímero
   y no vale SQLite en disco. Detalle en `BACKEND.md`.)
4. En **Settings → Environment Variables**, añade si no están ya:
   - `TURSO_DATABASE_URL` — URL de Turso (`libsql://...`).
   - `TURSO_AUTH_TOKEN` — token de Turso.
   - `MOD_TOKEN` — una contraseña larga que elijas tú: es la clave de
     moderación. Guárdala en un lugar seguro y **no la compartas**.
   - Opcional: `CORS_ORIGIN` — el dominio público, por ejemplo
     `https://tu-app.vercel.app`.
5. **Deploy.** Vercel te dará una URL como `https://tu-app.vercel.app`.
6. Comprueba `https://TU-APP.vercel.app/api/salud` (debe responder
   `{"ok":true,...}`) y el panel de moderación en
   `https://TU-APP.vercel.app/api/moderacion`.

## 4. Después del despliegue

- Pon la URL completa en `web/config.js`
  (`API_URL: "https://tu-app.vercel.app/api"`), haz
  `npx cap sync android` y genera el AAB para Play Store
  (ver `README.md` y `PLAYSTORE_CHECKLIST.md`).

## Qué contiene este paquete

- `web/` — PWA (tablón, formulario, filtros, iconos, política de privacidad).
- `api/` + `lib/` — API serverless para Vercel, misma validación de
  opciones cerradas y misma moderación (pendiente → aprobado).
- `vercel.json`, `package.json` — configuración de Vercel.
- `backend/` — backend local/Render con SQLite en disco (NO se usa en
  Vercel; está excluido en `.vercelignore`).
- `capacitor/` — proyecto Android para el AAB de Play Store.
- `BACKEND.md`, `README.md`, `PLAYSTORE_CHECKLIST.md` — documentación.
- `tests/` — pruebas (16/16 en local antes de empaquetar).
