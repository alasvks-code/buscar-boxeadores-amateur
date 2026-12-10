# Checklist para Play Store — «Buscar Boxeadores Amateur»

Nombre de la app: **Buscar Boxeadores Amateur** (no cambiar).
Package id propuesto: `com.buscarboxeadoresamateur.app`
Versión inicial: 1.0.0 (versionCode 1).

## 1. Qué está listo en esta carpeta

- [x] PWA en `web/` (index.html, app.js, logic.js, styles.css, manifest, service worker).
- [x] Tablas cerradas: sexo Femenino/Masculino, 13 categorías de peso, 6 niveles de
      experiencia (Debutante, 1–3, 4–8, 9–15, 16–25, más de 25), provincias oficiales.
- [x] Formulario con validación (categoría y experiencia se derivan del peso y de
      los combates; el contacto se valida según el medio elegido).
- [x] Filtros por texto, sexo, categoría, provincia y experiencia.
- [x] Apartado «¿Dónde te contactan?» con medio preferido y botón «Contactar por…».
- [x] Logotipo: silueta de dos boxeadores (negro y rojo) en `web/icons/logo.svg`,
      `icon-192.png`, `icon-512.png` y `maskable-512.png`.
- [x] Política de privacidad en `web/privacy-policy.html` (hay que publicarla en
      una URL pública y pegar esa URL en Play Console).
- [x] Tests de lógica: `node --test tests/test-logic.mjs` → 4/4 pasaron.
- [x] Web verificada sirviendo en local (HTTP 200 en index, manifest, sw, iconos).
- [x] **Desplegada en Vercel (2026-12-10):** https://buscar-boxeadores-amateur.vercel.app
  - `/api/salud` responde `{"ok":true,"app":"Buscar Boxeadores Amateur","anunciosActivos":0,"pendientes":0}` (verificado en vivo, HTTP 200).
  - Política de privacidad: https://buscar-boxeadores-amateur.vercel.app/privacy-policy.html (HTTP 200).
  - Manifiesto: https://buscar-boxeadores-amateur.vercel.app/manifest.webmanifest (HTTP 200).
  - Base Turso «database-aqua-castle» (plan Starter gratuito); `TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN` y `MOD_TOKEN` ya están en Vercel (Production y Preview).
- [x] **Anuncios compartidos entre dispositivos:** el backend Vercel (`api/` + Turso) está desplegado y la PWA usa `/api` en el mismo dominio. Los anuncios nuevos quedan pendientes hasta aprobarlos en `/api/moderacion`.
- [x] **Copia Android (Capacitor) apuntando a Vercel:** `capacitor/www/config.js` tiene `API_URL: "https://buscar-boxeadores-amateur.vercel.app/api"` (sin tocar `web/config.js`, que en Vercel sigue en `"/api"`). `npx cap sync android` verificado el 2026-12-10: `android/app/src/main/assets/public/config.js` lleva esa URL y el service worker v3 (la API no se cachea). Ojo: `capacitor/www/` es una copia de `web/`; al cambiar la web, hay que volver a copiar `web/` a `capacitor/www/` (salvo `config.js`) y hacer `cap sync` de nuevo.

## 2. Qué NO está listo (y por qué)

- [ ] **AAB sin generar.** En esta máquina no había Java ni Android SDK y se
      instalaron (JDK Temurin 17, SDK 34, Gradle 8.11.1, Bubblewrap y proyecto
      Capacitor con el package id correcto), pero `gradle assembleDebug` no
      termina aquí: el daemon de Gradle muere sin dejar log, con solo
      ~400–500 MB libres en la máquina. El 2026-12-10 se reintentó con los
      ajustes de memoria más bajos (`-Xmx512m`, `--no-daemon`, `bundleRelease`):
      también falló por memoria (ver `README.md`, «Lo que NO se pudo generar»).
      Hay que generar el AAB en un ordenador con más memoria libre (ver
      `README.md`). **Sin AAB no se puede publicar en Play Store.**
- [x] **Web publicada en una URL pública (HTTPS).** Desplegada en Vercel:
      https://buscar-boxeadores-amateur.vercel.app (manifiesto e iconos incluidos).
      La TWA puede apuntar a esa URL.
- [x] **Anuncios compartidos entre dispositivos.** Backend Vercel desplegado
      (ver arriba, sección 1). Ya no es un pendiente.
- [ ] **Clave de firma (keystore).** La crea Vanesa en su ordenador con
      `keytool` (ver `android-twa/README.md`). Nunca se ha pedido ni guardado
      ninguna contraseña o clave aquí. **Hay que guardar el keystore y su
      contraseña en un lugar seguro: si se pierde, no se podrá actualizar la app.**

## 3. Lo que tiene que hacer Vanesa en Play Console (su cuenta de desarrollador)

1. Entrar en [Google Play Console](https://play.google.com/console) con su cuenta
   de desarrollador (ya la tiene).
2. Crear aplicación → nombre «Buscar Boxeadores Amateur», idioma español,
   tipo «Aplicación», gratuita.
3. Rellenar la ficha: descripción corta y larga, icono 512×512
   (`web/icons/icon-512.png`), capturas de pantalla (hacerlas con el móvil
   desde la web publicada), categoría (Deportes), correo de contacto.
4. En «Privacidad de la app» / «Política de privacidad», pegar la URL pública
   de `privacy-policy.html`.
5. En «Acceso a la app» y «Contenido de la app», declarar que no hay compras,
   ni publicidad de terceros en esta versión, y responder el cuestionario
   de contenido (incluye la pregunta de menores: la app es para boxeo amateur).
6. Crear una versión (Producción o Pruebas internas) y subir el archivo `.aab`
   generado con los pasos de `android-twa/README.md`.
7. Si activa Play App Signing (recomendado), subir la clave con el proceso de
   Play Console y guardar su keystore original.
8. Enviar a revisión. La primera revisión de Google suele tardar varios días.

## 4. Generar el AAB (resumen; detalle en `android-twa/README.md`)

**Opción recomendada ahora: compilar en la nube con GitHub Actions**
(la máquina de trabajo no tiene memoria para Gradle). Workflow ya creado:
`.github/workflows/build-aab.yml`. Pasos, ficha lista para copiar y cómo
crear el keystore: ver `PLAYSTORE_FICHA.md`. Resumen: subir este proyecto
al repo `buscar-boxeadores-amateur` (zip actualizado:
`buscar-boxeadores-amateur-playstore.zip`), poner los 4 secretos del
keystore en GitHub, ejecutar el workflow en Actions y descargar
`app-release.aab` de Artifacts.

**Opción en un ordenador con Java 17 + Android SDK:**

```bash
# En un ordenador con Java 17 + Android SDK:
npm install -g @bubblewrap/cli
cd android-twa
bubblewrap init --manifest https://buscar-boxeadores-amateur.vercel.app/manifest.webmanifest
bubblewrap build   # pide crear/usar el keystore; genera el .aab
```

Sin keystore no se puede generar el AAB firmado. La URL pública ya existe:
https://buscar-boxeadores-amateur.vercel.app

## 5. Después de publicar

- Probar la app instalada desde Play Store en un móvil real: publicar un
  anuncio, filtrar, contactar por WhatsApp y marcar «Rival encontrado».
- El backend compartido ya está desplegado en Vercel (ver sección 1): todos
  ven los mismos anuncios aprobados. No hace falta desplegarlo antes de
  promocionar la app.
- Cada cambio de la web publicada exige regenerar el AAB y subir una nueva
  versión (subir el versionCode) en Play Console. Y si cambia la web, hay
  que volver a copiar `web/` a `capacitor/www/` (salvo `config.js`, que en
  Android lleva la URL completa de Vercel) y hacer `npx cap sync android`.
