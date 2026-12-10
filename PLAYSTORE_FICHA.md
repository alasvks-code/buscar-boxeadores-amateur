# Ficha de Play Store — «Buscar Boxeadores Amateur»

Lista para copiar en Play Console. Nombre, package y URLs ya verificados
contra la web publicada.

- **Nombre:** Buscar Boxeadores Amateur (no cambiar)
- **Package id:** `com.buscarboxeadoresamateur.app`
- **Versión:** 1.0.0 (versionCode 1)
- **Idioma:** español · **Categoría:** Deportes · **Gratuita**
- **Web:** https://buscar-boxeadores-amateur.vercel.app
- **Política de privacidad:** https://buscar-boxeadores-amateur.vercel.app/privacy-policy.html
- **Correo de contacto:** el que Vanesa ponga en Play Console

## Descripción corta (59 caracteres, límite 80)

Encuentra rival para tu combate de boxeo amateur en España.

## Descripción larga (para copiar tal cual)

¿Buscas rival para un combate de boxeo amateur en España? Esta es tu tablón.

Publica tu anuncio y encuentra a quien te encaje por peso, categoría,
experiencia y provincia. Todo con opciones cerradas, sin texto libre:
elige tu sexo, tu peso exacto —la categoría se marca sola—, tus combates
—tu nivel se coloca solo— y tu provincia. Así todos los anuncios son
claros, comparables y fáciles de filtrar.

Qué puedes hacer:
- Publicar un anuncio buscando rival, con peso, categoría, experiencia,
  récord de combates, ciudad, gimnasio, fecha y lugar de la velada.
- Ver la tabla de pesos con las 13 categorías, de peso mínimo a
  superpesado, y la tabla de experiencia: debutante, 1 a 3, 4 a 8, 9 a 15,
  16 a 25 y más de 25 combates.
- Buscar y filtrar por sexo, categoría, provincia, experiencia y texto.
- Elegir dónde te contactan: WhatsApp, teléfono, correo o Instagram,
  con un botón grande de contacto en cada anuncio.
- Editar tu anuncio, marcarlo como «Rival encontrado» o eliminarlo.
- Compartir un anuncio por enlace.

Los anuncios nuevos quedan pendientes hasta que se aprueban, para que el
tablón se mantenga limpio y ordenado. Sin compras dentro de la app y sin
publicidad de terceros en esta versión.

Hecha por y para el boxeo amateur español. Sube tu anuncio y encuentra
tu rival.

## AAB firmado con GitHub Actions (sin usar el ordenador de Vanesa)

El AAB no se pudo generar en la máquina de trabajo por falta de memoria.
La vía preparada es compilarlo en la nube, gratis, con el workflow
`.github/workflows/build-aab.yml` (ya creado en este proyecto).

### Paso 1. Subir el código a GitHub (solo Vanesa, con su cuenta alasvks-code)

Crear el repo vacío `buscar-boxeadores-amateur` en GitHub y subir esta
carpeta (o el zip actualizado `buscar-boxeadores-amateur-playstore.zip`).
No subir `node_modules`, ni `.env`, ni ningún `.keystore`.

### Paso 2. Crear el keystore una sola vez (en su ordenador)

```bash
keytool -genkeypair -v -keystore buscar-boxeadores-amateur.keystore \
  -alias buscar-boxeadores -keyalg RSA -keysize 2048 -validity 10000
```

Guardar el archivo `.keystore` y su contraseña en un lugar seguro y hacer
una copia. Si se pierde, no se podrá actualizar la app. No enviar la
contraseña a nadie ni por chat.

### Paso 3. Poner los secretos en GitHub

Repo → Settings → Secrets and variables → Actions → New repository secret:

- `KEYSTORE_BASE64`: el keystore en base64. En Mac/Linux:
  `base64 -w0 buscar-boxeadores-amateur.keystore`
  En Windows (PowerShell):
  `[Convert]::ToBase64String([IO.File]::ReadAllBytes("buscar-boxeadores-amateur.keystore"))`
- `KEYSTORE_PASSWORD`: la contraseña del keystore
- `KEY_ALIAS`: `buscar-boxeadores`
- `KEY_PASSWORD`: la contraseña de la clave (si es la misma que la del
  keystore, repetirla)

### Paso 4. Ejecutar el workflow y descargar el AAB

Repo → Actions → «Build AAB (Play Store)» → Run workflow. Al terminar,
en Artifacts, descargar `app-release.aab` (firmado). Sin secretos, el
artefacto sale como `app-release-unsigned.aab` y NO sirve para Play Store.

### Paso 5. Subir a Play Console

Play Console → crear la app «Buscar Boxeadores Amateur» → rellenar la
ficha con los textos de arriba, el icono 512×512
(`web/icons/icon-512.png`) y capturas hechas con el móvil desde la web
publicada → subir el `app-release.aab` en una versión (Pruebas internas
primero, si quiere probarla antes) → enviar a revisión. La primera
revisión de Google suele tardar varios días.

Si se activa Play App Signing (recomendado), guardar el keystore original:
es la llave de las actualizaciones futuras.

## Estado a 2026-12-10 por la mañana

- Web en vivo: https://buscar-boxeadores-amateur.vercel.app — `/api/salud`
  responde `{"ok":true,"app":"Buscar Boxeadores Amateur","anunciosActivos":0,"pendientes":0}`
  (comprobado a las 05:13 UTC, 06:13 hora de Madrid; sin anuncios aún).
- Turso «database-aqua-castle» y `MOD_TOKEN` ya están en Vercel. La
  contraseña de moderación NO está escrita en ningún archivo: Vanesa la
  puede ver en Vercel → Settings → Environment Variables.
- Falta solo el AAB firmado. El proyecto Android ya apunta a la URL de
  Vercel (`capacitor/www/config.js`) y `npx cap sync android` está hecho.
