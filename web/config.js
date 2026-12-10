// Configuración de la app.
//
// En Vercel, la API vive en el mismo dominio que la web: API_URL "/api"
// (relativa) y no hay que poner nada más. Por eso el valor por defecto es "/api".
//   - Desplegada en Vercel: las llamadas van a https://tu-app.vercel.app/api/...
//   - En local con `python3 -m http.server` y SIN backend: /api no existe,
//     la PWA lo detecta y usa localStorage (solo este dispositivo).
//   - En local contra el backend de backend/: pon "http://localhost:3000".
//   - En la app Android (Capacitor): la web va empaquetada y "/api" no
//     apunta a Vercel; pon la URL completa de tu despliegue, por ejemplo
//     "https://tu-app.vercel.app/api", antes de `npx cap sync android`.
// API_URL vacío ("") = siempre solo en este dispositivo, sin intentar el servidor.
window.BOXEO_CONFIG = { API_URL: "/api" };
