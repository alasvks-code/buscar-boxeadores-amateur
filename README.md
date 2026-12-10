# Buscar Boxeadores Amateur — versión para Play Store

Nombre mantenido: **Buscar Boxeadores Amateur** (no se ha cambiado a «Tu Rival de Boxeo España»).
Package id: `com.buscarboxeadoresamateur.app` · Versión 1.0.0 (versionCode 1).

## Qué hay en esta carpeta

| Ruta | Qué es |
|---|---|
| `web/` | PWA pública e instalable (la app). Ábrela con un servidor local: `cd web && python3 -m http.server 8123` |
| `web/index.html`, `app.js`, `logic.js`, `styles.css` | Tablón, formulario, filtros y lógica de clasificación |
| `web/manifest.webmanifest`, `web/sw.js` | Manifiesto PWA + service worker (funciona sin conexión) |
| `web/icons/logo.svg`, `icon-192.png`, `icon-512.png`, `maskable-512.png` | Logotipo: silueta de dos boxeadores enfrentándose (negro y rojo) |
| `web/privacy-policy.html` | Política de privacidad lista para publicar |
| `web/config.js` | `API_URL` "/api" = API de Vercel en el mismo dominio (ver `BACKEND.md`) |
| `api/`, `lib/`, `vercel.json`, `package.json` | Versión Vercel: API serverless (`api/`) con la misma app Express (`lib/app.js`) y Turso como base de datos (`lib/vercel-store.js`) |
| `capacitor/` | Proyecto Android (Capacitor 7.6.11) que empaqueta `web/` como app nativa |
| `capacitor/android/` | Proyecto Gradle con `applicationId com.buscarboxeadoresamateur.app` |
| `android-twa/` | Alternativa TWA con Bubblewrap (`twa-manifest.json` + instrucciones). Requiere URL pública HTTPS |
| `tests/test-logic.mjs` | Tests de la lógica de clasificación y filtros |
| `PLAYSTORE_CHECKLIST.md` | Checklist completo para Play Console |
| `BACKEND.md` | Por qué los anuncios no se comparten aún y cómo activar el backend |

Herramientas instaladas en esta máquina (fuera de esta carpeta, en `~/workspace/playstore/tools/`, ~920 MB):
JDK Temurin 17.0.21, Android SDK (cmdline-tools, platform-tools, build-tools 34.0.0, platforms android-34), Gradle 8.11.1 y Bubblewrap CLI (instalado globalmente con npm).

## Funciones (mismas que la versión web de Muse)

- Publicar anuncio buscando rival, con **opciones cerradas, sin texto libre para clasificar**:
  sexo Femenino/Masculino; peso exacto en kg (la categoría se marca sola);
  número de combates (la experiencia se coloca sola); provincia de la lista oficial.
- **Clasificación por tablas** visible en la app: 13 categorías de peso
  (Peso mínimo hasta 48 kg → Peso superpesado más de 92 kg) y 6 niveles de
  experiencia (Debutante, 1 a 3, 4 a 8, 9 a 15, 16 a 25, más de 25 combates).
- Récord (victorias/derrotas/empates, con suma ≤ combates), ciudad, gimnasio,
  fecha y lugar de la velada.
- **¿Dónde te contactan?** Medio preferido a elegir (WhatsApp, Teléfono, Correo
  o Instagram), dato validado según el medio, y botón «Contactar por…» en la tarjeta.
- Buscar por texto y filtrar por sexo, categoría, provincia y experiencia.
- Editar, marcar «Rival encontrado», eliminar, compartir un anuncio por enlace
  y exportar/importar anuncios en JSON.
- Sin datos reales inventados: la app arranca vacía.

## Verificación hecha (comandos probados)

```bash
node --test tests/test-logic.mjs
# 4/4 tests pasan: tabla de pesos (13), tabla de experiencia (6),
# validación rechaza sexo/categoría/experiencia/provincia fuera de lista
# y récord incoherente; filtros por sexo/categoría/provincia/experiencia/texto.

cd web && python3 -m http.server 8123
curl -s -o /dev/null -w "%{http_code}\n" http://127.0.0.1:8123/index.html        # 200
curl -s http://127.0.0.1:8123/manifest.webmanifest | python3 -m json.tool      # JSON válido
# sw.js, logic.js, icon-512.png (512×512) y privacy-policy.html: todos 200.
# Iconos verificados con PIL: 192×192, 512×512 y maskable 512×512.

cd capacitor && npm install && npx cap add android
# ✔ Proyecto Android creado; applicationId y namespace =
#   com.buscarboxeadoresamateur.app (verificado en android/app/build.gradle).
```

## Despliegue en Vercel — HECHO (2026-12-10)

- **URL de producción:** https://buscar-boxeadores-amateur.vercel.app
- **Salud de la API:** https://buscar-boxeadores-amateur.vercel.app/api/salud
  responde `{"ok":true,"app":"Buscar Boxeadores Amateur","anunciosActivos":0,"pendientes":0}`
  (verificado en vivo, HTTP 200).
- **Política de privacidad:** https://buscar-boxeadores-amateur.vercel.app/privacy-policy.html (HTTP 200).
- **Manifiesto:** https://buscar-boxeadores-amateur.vercel.app/manifest.webmanifest (HTTP 200).
- **Base de datos:** Turso «database-aqua-castle», plan Starter gratuito.
  `TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN` y `MOD_TOKEN` ya están en Vercel
  (Production y Preview). El valor de `MOD_TOKEN` no está guardado aquí:
  Vanesa lo puede ver en Vercel, Settings → Environment Variables.
- **Copia Android:** `capacitor/www/config.js` tiene
  `API_URL: "https://buscar-boxeadores-amateur.vercel.app/api"` y
  `npx cap sync android` está verificado: la copia sincronizada en
  `android/app/src/main/assets/public/config.js` lleva esa URL.
  `web/config.js` sigue en `"/api"` (mismo dominio en Vercel) y no se tocó.
  Al copiar `web/` a `capacitor/www/` se descubrió que la copia estaba
  desactualizada (service worker v2, `config.js` vacío): ya está sincronizada
  con `web/` (service worker v3, la API no se cachea).

## Lo que NO se pudo generar aquí (importante, no ocultarlo)

**No hay ningún archivo `.aab` ni `.apk` en esta entrega.** El pipeline de
compilación Android está preparado (JDK 17, SDK 34, Gradle 8.11.1, proyecto
Capacitor), pero `gradle assembleDebug` no termina en esta máquina:

- El daemon de Gradle arranca, consume CPU y luego desaparece sin dejar log ni
  salida (`Could not receive a message from the daemon`). La máquina tiene
  ~400–500 MB libres de 8 GB y el daemon necesita más; es un fallo de memoria
  del entorno, no del proyecto.
- Además, el proxy de salida de esta máquina rompe el HTTPS de Java
  (`sdkmanager` y Gradle fallan al descargar por ese proxy); por eso el SDK y
  Gradle se descargaron con `curl` y se instalaron a mano. En un ordenador
  normal con internet directo, ese problema no existe.

**Qué hacer:** generar el AAB en un ordenador con al menos 4 GB libres (o en
CI), con los comandos de abajo. No hace falta rehacer nada del proyecto.

Reintento el 2026-12-10, con los ajustes de memoria más bajos posibles
(`-Xmx512m -XX:MaxMetaspaceSize=256m`, `--no-daemon`, `gradle bundleRelease`
con el Gradle 8.11.1 ya instalado en `~/workspace/playstore/tools/`, con
`JAVA_HOME` y `ANDROID_HOME` de ahí): también falló. La máquina tenía
238 MB libres / 579 MB disponibles de 8 GB al arrancar; Gradle 8.11.1
arrancó, forkeó el daemon de un solo uso y murió con
`FAILURE: Build failed with an exception. * What went wrong: Could not
receive a message from the daemon.` (sin log útil). Es un fallo de memoria
del entorno, no del proyecto, y el proyecto Capacitor ya está sincronizado
con la URL de Vercel. Nota: `./gradlew` (el wrapper) ni siquiera llega a
arrancar aquí, porque intenta descargar Gradle y el proxy de salida rompe
el HTTPS de Java (`SSLException: Unsupported or unrecognized SSL message`);
hay que usar el Gradle ya instalado.

## Generar el AAB (en un ordenador con Java 17 + Android SDK)

```bash
cd capacitor
npm install
npx cap sync android          # copia www/ dentro de la app Android
cd android
./gradlew bundleRelease       # genera app/build/outputs/bundle/release/app-release.aab
# Si ./gradlew intenta descargar Gradle y falla por el proxy/HTTPS de esta
# máquina, usa el Gradle ya instalado: gradle bundleRelease --no-daemon
# (con JAVA_HOME y ANDROID_HOME de ~/workspace/playstore/tools/).
```

Antes, crear la clave de firma (lo hace Vanesa, una sola vez):

```bash
keytool -genkeypair -v -keystore buscar-boxeadores-amateur.keystore \
  -alias buscar-boxeadores -keyalg RSA -keysize 2048 -validity 10000
```

Y configurar la firma en `android/app/build.gradle` (bloque `signingConfigs`
+ `buildTypes.release.signingConfig`) con ese keystore. **Guardar el keystore
y su contraseña en un lugar seguro: si se pierde, no se podrá actualizar la app.**
Nunca se ha pedido ni guardado ninguna contraseña o clave aquí.

Si se prefiere TWA en vez de Capacitor: publicar primero `web/` en HTTPS y
seguir `android-twa/README.md` (`bubblewrap init --manifest https://TU-DOMINIO/manifest.webmanifest`
y luego `bubblewrap build`).

## Lo que falta antes de subir a Play Store

1. ~~Desplegar el backend compartido en **Vercel**~~ — **HECHO el 2026-12-10**
   (ver «Despliegue en Vercel — HECHO» arriba): la API y la web están en
   https://buscar-boxeadores-amateur.vercel.app, con Turso y `MOD_TOKEN`.
2. ~~Publicar `web/` en una URL pública HTTPS~~ — **HECHO**: es la misma URL
   de Vercel; de ahí salen la política de privacidad y el manifiesto para
   Play Console y para la TWA.
3. **Generar el `.aab` firmado** — **PENDIENTE, y es lo que bloquea publicar.**
   No se pudo generar en esta máquina (ver «Lo que NO se pudo generar aquí»):
   Gradle muere por falta de memoria. Hay que hacerlo en un ordenador con
   al menos 4 GB libres (o en CI), con los comandos de «Generar el AAB» de
   arriba. Antes, crear la clave de firma (lo hace Vanesa, una sola vez,
   con `keytool`) y configurarla en `android/app/build.gradle`.
4. Crear la ficha en Play Console con la cuenta de desarrollador que Vanesa ya
   tiene (ver `PLAYSTORE_CHECKLIST.md` paso a paso).

## Backend compartido (nuevo: construido y probado en local)

El backend está en `backend/` (Node.js + Express + SQLite, sin dependencias
de pago). La PWA ya está conectada: pon la URL del backend en `web/config.js`
(`API_URL`) y los anuncios se comparten entre todos los usuarios.

- Los anuncios nuevos quedan **pendientes** y solo aparecen en el tablón
  cuando se aprueban en el panel de moderación (`/moderacion`, con el token
  de `MOD_TOKEN`). Editar un anuncio aprobado lo devuelve a pendiente.
- Solo quien creó un anuncio puede editarlo, cerrarlo o borrarlo (token de
  edición que guarda la PWA en su dispositivo).
- El servidor vuelve a validar todas las opciones cerradas (sexo, categoría,
  experiencia, provincia, medio de contacto) y rechaza valores fuera de lista.
- Pruebas: `node --test tests/test-logic.mjs` (4/4) y `cd backend && npm test`
  (6/6), más prueba en vivo el 2026-12-09 (crear→pendiente→aprobar→listar,
  inválido rechazado, editar/cerrar/borrar). Datos de prueba limpiados; la
  base real está vacía.
- **Aún no desplegado:** falta una URL pública HTTPS. La opción elegida es
  **Vercel** (Vanesa ya tiene cuenta): pasos en `BACKEND.md`, sección
  Vercel. Sin desplegar, la PWA sigue usando `localStorage` (cada usuario
  ve solo sus anuncios).
- **Versión Vercel (nueva):** la web (`web/`) y la API (`api/`) se despliegan
  juntas en Vercel con `vercel.json`. La API es la misma app Express
  (`lib/app.js`), pero con **Turso (libSQL)** como base de datos, porque
  en Vercel el disco es efímero y un SQLite en disco perdería los anuncios.
  `web/config.js` ya apunta a `/api` (mismo dominio en Vercel). Pruebas:
  `npm test` desde la raíz (4/4 lógica + 6/6 API Vercel + 6/6 backend),
  más prueba en vivo del handler con base libSQL local. **No probado en
  Vercel real ni contra Turso en la nube** (no se tiene la cuenta de Vanesa).
  Pasos para ella: subir el proyecto a un repo Git, importarlo en Vercel,
  crear la base Turso (desde el Marketplace de Vercel o turso.tech), poner
  `TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN` y `MOD_TOKEN` en variables de
  entorno, y desplegar. Detalle en `BACKEND.md`.
