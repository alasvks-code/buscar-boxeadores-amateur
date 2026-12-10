// Almacén para Vercel: Turso (libSQL).
//
// POR QUÉ TURSO Y NO SQLITE EN DISCO (léelo antes de desplegar):
// Vercel es serverless y su sistema de archivos es EFÍMERO: cada función
// arranca en un entorno limpio y lo que se escriba en disco se pierde al
// terminar la petición, y no se comparte entre despliegues ni entre
// instancias. Un SQLite en disco en Vercel perdería los anuncios. No finjas
// que persiste: no persiste.
//
// Turso es la base elegida porque:
//   - Habla el mismo dialecto SQLite que el backend actual: el esquema, las
//     consultas y los `?` de lib/app.js funcionan tal cual, sin reescribir
//     nada a PostgreSQL.
//   - Su cliente funciona por HTTP, que es lo que necesita una función
//     serverless (sin conexiones TCP persistentes que Vercel no mantiene).
//   - Tiene plan gratuito (500 bases de datos, 9 GB de almacenamiento,
//     500 M de filas leídas al mes) y se puede crear desde el Marketplace
//     de Vercel, sin salir de su panel.
//   - No se guarda ninguna credencial aquí: la URL y el token van en
//     variables de entorno de Vercel (TURSO_DATABASE_URL y TURSO_AUTH_TOKEN).
//
// Alternativa documentada (no implementada): Vercel Postgres. No necesita
// cuenta aparte, pero es PostgreSQL: habría que reescribir las consultas
// (placeholders $1, $2, tipos, LIKE). Si Vanesa prefiere no crear cuenta en
// Turso, ese es el camino, pero es más trabajo y no está hecho.
//
// Para probar en local sin Turso, TURSO_DATABASE_URL puede ser un archivo:
//   TURSO_DATABASE_URL=file:/tmp/boxeo-prueba.db
// (libSQL abre un SQLite local; SOLO para pruebas, nunca en producción).

import { createClient } from "@libsql/client";
import { ESQUEMA_SQL } from "./app.js";

export function getVercelStore() {
  const url = process.env.TURSO_DATABASE_URL;
  if (!url) {
    throw new Error(
      "Falta TURSO_DATABASE_URL en las variables de entorno de Vercel. " +
        "Crea la base de datos Turso y pon su URL (y TURSO_AUTH_TOKEN) en Vercel. Ver BACKEND.md, sección Vercel."
    );
  }
  const authToken = process.env.TURSO_AUTH_TOKEN || undefined;
  const client = createClient({ url, authToken });
  return {
    get: async (sql, ...params) => (await client.execute({ sql, args: params })).rows[0],
    all: async (sql, ...params) => (await client.execute({ sql, args: params })).rows,
    run: async (sql, ...params) => {
      await client.execute({ sql, args: params });
    },
    // executeMultiple acepta varias sentencias (el esquema tiene CREATE TABLE + CREATE INDEX).
    init: async () => {
      await client.executeMultiple(ESQUEMA_SQL);
    },
  };
}
