// Entrada compartida de las funciones serverless de Vercel.
//
// Las funciones de api/ delegan aquí. La app Express (lib/app.js) y el
// almacén Turso (lib/vercel-store.js) se crean una sola vez por instancia
// (la primera petición inicializa el esquema con CREATE TABLE IF NOT EXISTS;
// las siguientes reutilizan la app ya creada).

import { createApp } from "./app.js";
import { getVercelStore } from "./vercel-store.js";

let appPromise = null;

export function getVercelApp() {
  if (!appPromise) {
    appPromise = (async () => {
      const store = getVercelStore();
      await store.init();
      return createApp({ store }).app;
    })();
  }
  return appPromise;
}

export default async function vercelHandler(req, res) {
  try {
    const app = await getVercelApp();
    // Vercel entrega la URL original (/api/anuncios?...). Express espera
    // las rutas sin el prefijo /api, así que se quita aquí.
    // Si la ruta ya viene sin prefijo, no se toca.
    const url = new URL(req.url, "http://localhost");
    let ruta = url.pathname.replace(/^\/api/, "") || "/";
    if (ruta === "/") ruta = "/salud"; // /api (raíz) responde con el estado.
    req.url = ruta + url.search;
    return app(req, res);
  } catch (err) {
    console.error(err);
    if (!res.headersSent) {
      res.status(500).json({
        error:
          "Backend no configurado: falta TURSO_DATABASE_URL en las variables de entorno de Vercel. Ver BACKEND.md, sección Vercel.",
      });
    }
  }
}
