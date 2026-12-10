// Backend compartido de "Buscar Boxeadores Amateur" (local / Render).
// Node.js + Express + SQLite en disco (node:sqlite, sin dependencias nativas
// ni de pago). La app Express vive en ../lib/app.js y se comparte con las
// funciones serverless de Vercel (api/), que usan Turso en vez de SQLite en
// disco porque en Vercel el disco es efímero y no persiste (ver
// lib/vercel-store.js y BACKEND.md, sección Vercel).
//
// Uso en local:
//   MOD_TOKEN=pon-aqui-tu-clave-de-moderacion PORT=3000 npm start
// Sin MOD_TOKEN, se genera uno aleatorio para la sesión y se muestra en consola.

import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { DatabaseSync } from "node:sqlite";
import { createApp, ESQUEMA_SQL } from "../lib/app.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Adaptador síncrono de node:sqlite a la interfaz async del store
// (get/all/run/init) que usa lib/app.js.
function sqliteStore(dbPath) {
  const rutaDb = dbPath || process.env.DB_PATH || path.join(__dirname, "data", "anuncios.db");
  fs.mkdirSync(path.dirname(rutaDb), { recursive: true });
  const db = new DatabaseSync(rutaDb);
  db.exec(ESQUEMA_SQL);
  return {
    db,
    get: async (sql, ...params) => db.prepare(sql).get(...params),
    all: async (sql, ...params) => db.prepare(sql).all(...params),
    run: async (sql, ...params) => {
      db.prepare(sql).run(...params);
    },
    init: async () => {
      db.exec(ESQUEMA_SQL);
    },
  };
}

export function crearServidor({ dbPath, modToken } = {}) {
  const store = sqliteStore(dbPath);
  const tokenMod = modToken || process.env.MOD_TOKEN || crypto.randomBytes(16).toString("hex");
  const { app } = createApp({ store, modToken: tokenMod });
  return { app, db: store.db, modToken: tokenMod };
}

const esPrincipal = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (esPrincipal) {
  const { app, modToken } = crearServidor();
  const puerto = Number(process.env.PORT || 3000);
  app.listen(puerto, "0.0.0.0", () => {
    console.log(`Buscar Boxeadores Amateur — backend en http://localhost:${puerto}`);
    console.log(`Salud: http://localhost:${puerto}/salud`);
    console.log(`Panel de moderación: http://localhost:${puerto}/moderacion`);
    if (!process.env.MOD_TOKEN) console.log(`MOD_TOKEN generado para esta sesión: ${modToken}`);
  });
}
