# Backend compartido — Buscar Boxeadores Amateur

Node.js + Express + SQLite (sin dependencias de pago). La base es un archivo
`data/anuncios.db` que se crea solo al arrancar.

## Arrancar en local

```bash
cd backend
npm install
MOD_TOKEN=elige-una-clave-larga PORT=3000 npm start
# Backend en http://localhost:3000
# Salud: http://localhost:3000/salud
# Panel de moderación: http://localhost:3000/moderacion
```

Sin `MOD_TOKEN`, el servidor genera uno aleatorio y lo muestra en consola
(solo sirve para esa sesión; en producción pon siempre uno fijo en las
variables de entorno del hosting).

## Endpoints

| Método | Ruta | Qué hace |
|---|---|---|
| GET | `/salud` | Estado: anuncios activos y pendientes |
| GET | `/anuncios?texto&sexo&categoriaId&provincia&experienciaId` | Tablón público: solo **aprobados y activos** |
| GET | `/anuncios/:id` | Un anuncio aprobado |
| POST | `/anuncios` | Crear anuncio → queda **pendiente**; devuelve `id` y `editToken` (201) |
| PUT | `/anuncios/:id` | Editar (solo con su `editToken`); vuelve a **pendiente** |
| PATCH | `/anuncios/:id/estado` | `{"estado":"cerrado"}` = Rival encontrado, o `"activo"` (con `editToken`) |
| DELETE | `/anuncios/:id` | Borrar (con `editToken`) |
| GET | `/moderacion/pendientes?token=...` | Lista de pendientes (solo moderador) |
| POST | `/anuncios/:id/aprobar` | Aprobar (token de moderación) |
| POST | `/anuncios/:id/rechazar` | Rechazar, con `{"motivo":"..."}` opcional |
| GET | `/moderacion` | Panel HTML sencillo de moderación |

El `editToken` se devuelve **solo al crear** el anuncio. La PWA lo guarda en
el dispositivo y lo usa para editar, cerrar o borrar ese anuncio. Quien no lo
tiene no puede tocar anuncios de otros. El token de moderación (`MOD_TOKEN`)
es aparte y solo lo tiene Vanesa / quien modere.

## Validación en servidor

Reutiliza `../web/logic.js` (`validarAnuncio`): se rechazan con 400 los valores
fuera de las listas cerradas (sexo, categoría, experiencia, provincia, medio
de contacto y su dato), el peso fuera de 35–150 kg, los combates fuera de
0–300 y un récord cuya suma supere los combates. La categoría y la experiencia
deben coincidir con el peso y con los combates; si no se envían, el servidor
las deriva. Los filtros con valores fuera de lista también se rechazan.

## Despliegue

Ver `../BACKEND.md` (paso a paso para Vercel —opción elegida—, Render y
Fly.io, y el hueco para Supabase si se prefiere). Resumen: `npm install && npm start`, con las
variables `PORT` (la fija la plataforma), `MOD_TOKEN` y `DB_PATH` en el panel
del hosting. En Render se puede usar el `render.yaml` de esta carpeta.

> ⚠️ Este backend usa SQLite en disco y **NO sirve para Vercel**: en Vercel
> el sistema de archivos es efímero y los anuncios se perderían. La versión
> de Vercel está en `../api/` + `../lib/` y usa Turso (libSQL) como base de
> datos; ver `../BACKEND.md`, sección Vercel.
