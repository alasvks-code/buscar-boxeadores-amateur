# Backend compartido — Buscar Boxeadores Amateur

**Estado: construido y probado en local.** El backend está en `backend/`
(Node.js + Express + SQLite, sin dependencias de pago). La PWA (`web/`) ya
está conectada: si `web/config.js` tiene `API_URL`, usa el backend; si no,
sigue guardando solo en el dispositivo.

## Despliegue en Vercel (opción elegida — Vanesa ya tiene cuenta)

La web y la API se despliegan juntas en Vercel desde este mismo proyecto:
la PWA es el contenido estático (`web/`) y la API son funciones serverless
en `api/` (ver `vercel.json`). `web/config.js` ya apunta a `/api` por
defecto, que en Vercel es el mismo dominio de la web.

### ⚠️ Por qué NO se usa SQLite en disco en Vercel (importante, no ocultarlo)

Vercel es serverless y su sistema de archivos es **efímero**: cada función
arranca en un entorno limpio y lo que se escriba en disco se pierde al
terminar la petición, y no se comparte entre despliegues ni entre instancias.
**Un SQLite en disco en Vercel perdería los anuncios.** Por eso la versión
de Vercel NO usa `backend/server.js` con SQLite en disco.

En su lugar usa **Turso (libSQL)**, elegido porque:
- Habla el mismo dialecto SQLite que el backend actual: el esquema, las
  consultas y los `?` funcionan tal cual, sin reescribir nada a PostgreSQL.
- Su cliente funciona por HTTP, que es lo que necesita una función
  serverless (sin conexiones TCP persistentes).
- Tiene plan gratuito (500 bases de datos, 9 GB, 500 M de filas leídas/mes)
  y se puede crear desde el Marketplace de Vercel, sin salir de su panel.
- La app Express es la misma (`lib/app.js`): misma validación de opciones
  cerradas, misma moderación pendiente/aprobado, mismos tokens de edición.

Alternativa (no implementada): Vercel Postgres. No necesita cuenta aparte,
pero es PostgreSQL y habría que reescribir las consultas; es más trabajo.

### Pasos para Vanesa en su cuenta de Vercel (nada se ha subido aún)

1. **Sube este proyecto a un repositorio Git** (GitHub, GitLab o Bitbucket)
   a su nombre. No subas `node_modules/`, `backend/data/*.db`, `.env` ni
   `.vercel/` (ya están en `.gitignore`).
2. En [Vercel](https://vercel.com), **Add New → Project → Import** ese
   repositorio. Vercel detecta el `vercel.json` de la raíz: la web es `web/`
   y la API es `api/`. No hace falta poner Build Command ni Output Directory
   (ya están en `vercel.json`); deja los valores que propone Vercel.
3. **Crea la base de datos Turso.** Dos formas:
   - **Desde Vercel (recomendado):** en el proyecto, Storage → Add →
     Turso (Marketplace) → Create. Vercel crea la base y añade sola las
     variables `TURSO_DATABASE_URL` y `TURSO_AUTH_TOKEN`.
   - **O en [turso.tech](https://turso.tech)** (cuenta gratuita): crea una
     base de datos, copia su URL (`libsql://...`) y crea un token
     (`turso db tokens create <nombre-base>`), y ponlos a mano en Vercel
     (paso 4).
4. En el proyecto de Vercel, **Settings → Environment Variables**, añade
   (si el Marketplace no las puso ya):
   - `TURSO_DATABASE_URL` = la URL de Turso (`libsql://...`).
   - `TURSO_AUTH_TOKEN` = el token de Turso.
   - `MOD_TOKEN` = una contraseña larga que elija Vanesa: es la clave de
     moderación (guárdala; nunca se ha pedido ni guardado ninguna aquí).
   - Opcional: `CORS_ORIGIN` = el dominio público de la web
     (por ejemplo `https://tu-app.vercel.app`).
5. **Deploy.** Vercel te dará una URL como `https://tu-app.vercel.app`.
6. Comprueba `https://TU-APP.vercel.app/api` (debe responder
   `{"ok":true,"app":"Buscar Boxeadores Amateur",...}`) y
   `https://TU-APP.vercel.app/api/salud`. El panel de moderación está en
   `https://TU-APP.vercel.app/api/moderacion`.
7. **Regenerar el AAB después:** pon la URL completa de Vercel en
   `capacitor/www/config.js` (`API_URL: "https://buscar-boxeadores-amateur.vercel.app/api"`,
   ya hecho el 2026-12-10), haz `npx cap sync android` y genera el AAB (ver `README.md`).
   **No** la pongas en `web/config.js`: en Vercel la web usa `"/api"` y cambiarlo
   rompería la web publicada.

### Qué NO se ha probado en Vercel real

La versión de Vercel está probada en local (tests `tests/test-vercel-api.mjs`,
6/6, y prueba en vivo con el handler real y una base libSQL local), pero **no
se ha desplegado en Vercel ni se ha probado contra Turso en la nube**,
porque no se tiene la cuenta de Vanesa. El primer despliegue puede necesitar
algún ajuste pequeño (por ejemplo, variables de entorno), y eso se hace en su
panel.

### Despliegue local de la versión Vercel (para probar sin desplegar)

```bash
# Desde la raíz del proyecto:
npm install
TURSO_DATABASE_URL=file:/tmp/boxeo-prueba.db MOD_TOKEN=una-clave-de-prueba npm test
# Pruebas: tests/test-logic.mjs (4/4), tests/test-vercel-api.mjs (6/6),
# backend (6/6). La base de prueba es un archivo temporal que se borra.
```

## Despliegue en Render / Fly.io (alternativas, sin Vercel)

## Cómo funciona

- **Tablón compartido:** `GET /anuncios` devuelve solo los anuncios
  **aprobados y activos**. Todos los usuarios ven los mismos.
- **Moderación previa:** los anuncios nuevos quedan **pendientes** y no
  aparecen en el tablón hasta que se aprueban en el panel de moderación
  (`GET /moderacion`, con el token de `MOD_TOKEN`). Así nadie publica lo que
  quiera sin control, además de las opciones cerradas.
- **Editar solo lo tuyo:** al crear un anuncio, el servidor devuelve un
  `editToken` que la PWA guarda en ese dispositivo. Solo con ese token se
  puede editar, marcar «Rival encontrado» o borrar ese anuncio.
- **Editar vuelve a pendiente:** si se edita un anuncio aprobado, vuelve a
  quedar pendiente de revisión.
- **Validación en servidor:** reutiliza `web/logic.js` (`validarAnuncio`).
  Se rechazan con 400 los valores fuera de las listas cerradas (sexo,
  categoría, experiencia, provincia, medio de contacto y su dato), el peso
  fuera de 35–150 kg, los combates fuera de 0–300 y un récord cuya suma
  supere los combates. Los filtros con valores fuera de lista también se
  rechazan con 400. Nunca se fía solo de la validación del navegador.

## Esquema (SQLite, tabla `anuncios`)

| Campo | Tipo | Notas |
|---|---|---|
| `id` | TEXT PK | `a-<uuid>`, lo genera el servidor |
| `nombre` | TEXT | Obligatorio, máx. 60 |
| `sexo` | TEXT | `Femenino` \| `Masculino` |
| `pesoKg` | REAL | 35–150 |
| `categoriaId` | TEXT | Uno de los 13 ids de `web/logic.js`; debe coincidir con el peso |
| `combates` | INTEGER | 0–300 |
| `experienciaId` | TEXT | Uno de los 6 ids; debe coincidir con los combates |
| `victorias`, `derrotas`, `empates` | INTEGER | ≥ 0, suma ≤ combates |
| `provincia` | TEXT | Una de la lista oficial |
| `ciudad` | TEXT | Obligatoria |
| `gimnasio`, `lugarVelada` | TEXT | Opcionales |
| `fechaVelada` | TEXT | Fecha opcional (ISO) |
| `medioContacto` | TEXT | `WhatsApp` \| `Teléfono` \| `Correo` \| `Instagram` |
| `datoContacto` | TEXT | Validado según el medio |
| `estado` | TEXT | `activo` \| `cerrado` (Rival encontrado) |
| `moderacion` | TEXT | `pendiente` \| `aprobado` \| `rechazado` |
| `motivo_rechazo` | TEXT | Opcional, al rechazar |
| `edit_token` | TEXT | Solo lo conoce quien creó el anuncio |
| `creado`, `actualizado` | TEXT | Fechas ISO |

## Endpoints

| Método | Ruta | Qué hace |
|---|---|---|
| GET | `/salud` | Estado: anuncios activos y pendientes |
| GET | `/anuncios?texto&sexo&categoriaId&provincia&experienciaId` | Tablón público (aprobados y activos) |
| GET | `/anuncios/:id` | Un anuncio aprobado |
| POST | `/anuncios` | Crear → queda **pendiente**; devuelve `id` y `editToken` (201) |
| PUT | `/anuncios/:id` | Editar, con `editToken`; vuelve a **pendiente** |
| PATCH | `/anuncios/:id/estado` | `{"estado":"cerrado"}` o `"activo"`, con `editToken` |
| DELETE | `/anuncios/:id` | Borrar, con `editToken` (cabecera `X-Edit-Token`) |
| GET | `/moderacion/pendientes?token=...` | Pendientes (solo moderador) |
| POST | `/anuncios/:id/aprobar` | Aprobar (token de moderación) |
| POST | `/anuncios/:id/rechazar` | Rechazar, con `{"motivo":"..."}` opcional |
| GET | `/moderacion` | Panel HTML sencillo de moderación |

Límites anti-spam incluidos: 20 anuncios por IP y hora, 200 lecturas por IP
y minuto. CORS abierto por defecto (tablón público); en producción se puede
restringir con `CORS_ORIGIN` al dominio de la PWA.

## Arrancar en local

```bash
cd backend
npm install
MOD_TOKEN=elige-una-clave-larga PORT=3000 npm start
# Backend en http://localhost:3000
# Salud: http://localhost:3000/salud
# Panel de moderación: http://localhost:3000/moderacion
```

Sin `MOD_TOKEN`, el servidor genera uno aleatorio para la sesión y lo muestra
en consola. Variables en `backend/.env.example` (`PORT`, `MOD_TOKEN`,
`DB_PATH`, `CORS_ORIGIN`). La base se crea sola en `backend/data/anuncios.db`.

Para que la PWA use este backend en local, pon en `web/config.js`:

```js
window.BOXEO_CONFIG = { API_URL: "http://localhost:3000" };
```

Y sirve la web con `cd web && python3 -m http.server 8123`.

## Pruebas (comandos probados)

```bash
node --test tests/test-logic.mjs        # 4/4: tablas, validación y filtros
cd backend && npm test                  # 6/6: crear→pendiente→aprobar→listar,
                                        # valores inválidos rechazados, filtros,
                                        # editar/cerrar/borrar con editToken,
                                        # aprobar sin token rechazado
# Versión Vercel (desde la raíz del proyecto; usa una base libSQL temporal):
npm test                                # 4/4 lógica + 6/6 API Vercel + 6/6 backend
```

Prueba en vivo hecha el 2026-12-09: backend en local, anuncio válido creado
(201, pendiente, no visible en el tablón), valor inválido rechazado (400),
aprobar sin token rechazado (403), aprobar con token (200, ya visible),
editar con editToken (vuelve a pendiente), marcar «Rival encontrado» y borrar.
Datos de prueba limpiados; la base real quedó vacía.

## Desplegarlo (paso a paso)

El backend no está desplegado todavía: hace falta una URL pública HTTPS.
Sin crear cuentas ni credenciales aquí; las crea Vanesa (o quien ella diga)
a su nombre.

### Opción A — Render (plan gratuito)

1. Sube esta carpeta a un repositorio Git (GitHub/GitLab) a nombre de Vanesa.
   No subas `backend/data/*.db`, `node_modules/` ni `.env` (ya están en
   `backend/.gitignore`).
2. En [Render](https://render.com), crea un **Web Service** desde ese
   repositorio. En el panel hay un `backend/render.yaml` ya preparado:
   `buildCommand: npm install`, `startCommand: npm start`, plan gratuito.
   Render fija `PORT` solo; no hay que ponerlo a mano.
3. En «Environment» del servicio, añade como variable secreta:
   `MOD_TOKEN` = una contraseña larga que elija Vanesa (guárdala, es la
   clave de moderación). Opcional: `CORS_ORIGIN` = el dominio público de la
   PWA (por ejemplo `https://tu-dominio.com`).
4. Despliega. Render te dará una URL como
   `https://buscar-boxeadores-amateur-backend.onrender.com`.
5. Comprueba `https://TU-URL/salud` (debe responder `{"ok":true,...}`).
6. Pon esa URL en `web/config.js` (`API_URL`), vuelve a publicar la web
   (ver `PLAYSTORE_CHECKLIST.md`) y regenera el AAB (`npx cap sync android`
   y `./gradlew bundleRelease`, ver `README.md`).

Aviso del plan gratuito de Render: el servicio se duerme si nadie lo usa
y la primera petición puede tardar ~30–60 s en despertar. Es normal.

### Opción B — Fly.io (también gratuito)

1. Instala `flyctl` y entra con la cuenta de Vanesa (`fly auth login`).
2. Desde la raíz del proyecto: `fly launch --dockerfile Dockerfile`
   (hay un `Dockerfile` en la raíz). Elige la región más cercana
   (por ejemplo `mad`).
3. Pon el token: `fly secrets set MOD_TOKEN=tu-clave-larga`.
4. `fly deploy`. Fly te dará una URL `https://TU-APP.fly.dev`.
5. Pasos 5 y 6 iguales que en Render.

### Opción C — Supabase / Firebase (alternativa, no construida)

Si se prefiere no gestionar un servidor, se puede usar la API REST de
Supabase con la tabla `anuncios` del esquema de arriba. Habría que adaptar
`web/app.js` a esa API y añadir la moderación con el campo `moderacion`.
No está implementado en esta entrega; el backend de `backend/` ya cubre
ese mismo esquema y es la opción preparada.

## Límites que quedan

- Sin desplegar, los anuncios no se comparten entre dispositivos: la PWA
  usa `localStorage` hasta que `API_URL` apunte a un backend público.
- **En Vercel, SQLite en disco NO persiste** (sistema de archivos efímero).
  La versión de Vercel usa Turso por eso (ver arriba). No uses
  `backend/server.js` con SQLite en disco dentro de Vercel: perdería los
  anuncios. El backend de `backend/` sigue siendo válido para local y Render.
- En el plan gratuito de Render el servicio se duerme y la primera petición
  tarda ~30–60 s; y su disco no es persistente, así que hay que exportar la
  base antes de redesplegar (en Fly.io, añadir volumen persistente para
  `backend/data`). En Turso (Vercel) la base sí persiste: es un servicio de
  base de datos, no un disco efímero.
- No hay cuentas de usuario ni contraseñas: cualquiera con el enlace puede
  publicar (eso sí, solo con opciones cerradas y pasando por moderación).
  Si se quiere control de acceso, hay que añadir autenticación en el
  backend (no incluida).
- El panel de moderación es sencillo (una página, un token). Si modera más
  de una persona, conviene cambiar `MOD_TOKEN` por cuentas con contraseña
  (no incluido).
- En Vercel, el límite anti-spam por IP vive en la memoria de cada instancia
  serverless, así que es orientativo, no un límite global. La moderación
  previa sigue siendo la protección real.
