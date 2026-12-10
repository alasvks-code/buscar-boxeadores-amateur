// Configuración de la app — copia Android (Capacitor).
//
// Esta copia va empaquetada dentro de la app Android, así que "/api"
// NO apunta a Vercel: aquí va la URL completa del despliegue en Vercel.
//   API: https://buscar-boxeadores-amateur.vercel.app/api
//   Salud: https://buscar-boxeadores-amateur.vercel.app/api/salud
//          -> {"ok":true,"app":"Buscar Boxeadores Amateur","anunciosActivos":0,"pendientes":0}
// NO tocar web/config.js: en Vercel la web usa "/api" (mismo dominio).
// Los anuncios nuevos quedan pendientes de moderación y solo aparecen
// en el tablón cuando se aprueban (ver BACKEND.md).
window.BOXEO_CONFIG = { API_URL: "https://buscar-boxeadores-amateur.vercel.app/api" };
