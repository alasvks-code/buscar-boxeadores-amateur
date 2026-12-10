// Función serverless de Vercel: /api/* (catch-all).
// Delega en lib/vercel-app.js, que crea la app Express con el almacén Turso.
import handler from "../lib/vercel-app.js";

export default handler;
