// Función serverless de Vercel: /api/anuncios/:id (ver, editar, borrar).
// Existe como archivo propio porque el catch-all api/[...ruta].js no recibe
// rutas de varios segmentos en los despliegues por zip de Vercel.
import handler from "../../lib/vercel-app.js";

export default handler;
