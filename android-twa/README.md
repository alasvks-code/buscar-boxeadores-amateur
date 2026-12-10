# Proyecto Android (TWA) — Buscar Boxeadores Amateur

Una TWA (Trusted Web Activity) es una app Android que abre la PWA de `web/`
a pantalla completa. Es la vía recomendada por Google para llevar una web a
Play Store sin reescribirla como app nativa.

- Nombre: **Buscar Boxeadores Amateur** (no cambiar).
- Package id: `com.buscarboxeadoresamateur.app`
- Versión: 1.0.0 (versionCode 1).

## Requisitos (no estaban en la máquina de trabajo)

- Java JDK 17 (se intentó instalar con `apt-get install openjdk-17-jdk-headless`).
- Android SDK: command-line tools + `platforms;android-34` + `build-tools;34.0.0`.
- Node.js 18+ y Bubblewrap (`npm install -g @bubblewrap/cli`).
- La PWA publicada en una URL pública HTTPS (ver paso 1).

## Paso 1. Publicar la PWA

Sube el contenido de `../web/` a un hosting con HTTPS, por ejemplo Netlify,
Vercel o GitHub Pages. Comprueba en el navegador:

- `https://TU-DOMINIO/index.html` carga.
- `https://TU-DOMINIO/manifest.webmanifest` devuelve el manifiesto.
- `https://TU-DOMINIO/icons/icon-512.png` carga.
- La política de privacidad está en `https://TU-DOMINIO/privacy-policy.html`.

Sustituye `TU-DOMINIO` por ese dominio en `twa-manifest.json`.

## Paso 2. Generar el proyecto TWA

```bash
npm install -g @bubblewrap/cli
cd android-twa
# Usa el manifiesto de la web ya publicada:
bubblewrap init --manifest https://TU-DOMINIO/manifest.webmanifest
```

Bubblewrap pedirá: nombre, package id (`com.buscarboxeadoresamateur.app`),
colores, icono y datos del keystore. Hay un `twa-manifest.json` de ejemplo en
esta carpeta con esos valores ya puestos (cambia `host` por tu dominio).

## Paso 3. Crear la clave de firma (keystore) — lo hace Vanesa

```bash
keytool -genkeypair -v -keystore buscar-boxeadores-amateur.keystore \
  -alias buscar-boxeadores -keyalg RSA -keysize 2048 -validity 10000
```

Te pedirá una contraseña y tus datos. **Guarda el archivo `.keystore` y la
contraseña en un lugar seguro y haz una copia.** Si se pierde, no podrás
actualizar la app en Play Store. No compartas ni envíes esa contraseña a nadie.

## Paso 4. Generar el AAB

```bash
bubblewrap build
```

Genera `app-release-bundle.aab` en el proyecto. Ese es el archivo que se sube
a Play Console.

## Paso 5. Subir a Play Console

1. Play Console → tu app «Buscar Boxeadores Amateur» → Versión → Producción
   (o Pruebas internas para probar primero).
2. Sube el `.aab`, rellena la ficha y la política de privacidad (ver
   `../PLAYSTORE_CHECKLIST.md`).
3. Envía a revisión.

## Nota importante

Sin la URL pública HTTPS no se puede generar la TWA, y sin keystore no se
puede firmar el AAB. Ninguno de esos dos pasos se ha hecho aquí: no se ha
subido nada a Play Store ni se ha usado ninguna credencial de Vanesa.
