// App Express compartida de "Buscar Boxeadores Amateur".
//
// La usan dos entradas distintas con el MISMO comportamiento:
//   - backend/server.js  (local / Render): almacén SQLite en disco (node:sqlite).
//   - api/[...ruta].js   (Vercel): almacén Turso (libSQL, ver lib/vercel-store.js).
//
// El almacén ("store") es solo esta interfaz asíncrona:
//   get(sql, ...params) -> fila | undefined
//   all(sql, ...params) -> filas[]
//   run(sql, ...params) -> void
//   init()              -> crea las tablas si no existen (idempotente)
//
// La validación en servidor reutiliza ../web/logic.js, la misma que usa la
// PWA, así que un anuncio válido en el navegador lo es también aquí.
//
// Moderación: los anuncios nuevos quedan "pendientes" y NO se publican
// (no aparecen en GET /anuncios) hasta que un moderador los aprueba.
// El moderador usa el token de MOD_TOKEN (variable de entorno).
// Cada anuncio tiene además un token de edición (editToken) que se devuelve
// solo al crearlo: solo quien lo tiene puede editarlo, cerrarlo o borrarlo.

import crypto from "node:crypto";
import express from "express";
import {
  SEXOS,
  TABLA_PESOS,
  TABLA_EXPERIENCIA,
  PROVINCIAS,
  validarAnuncio,
} from "../web/logic.js";

export const ESQUEMA_SQL = `
    CREATE TABLE IF NOT EXISTS anuncios (
      id TEXT PRIMARY KEY,
      nombre TEXT NOT NULL,
      sexo TEXT NOT NULL,
      pesoKg REAL NOT NULL,
      categoriaId TEXT NOT NULL,
      combates INTEGER NOT NULL,
      experienciaId TEXT NOT NULL,
      victorias INTEGER NOT NULL DEFAULT 0,
      derrotas INTEGER NOT NULL DEFAULT 0,
      empates INTEGER NOT NULL DEFAULT 0,
      provincia TEXT NOT NULL,
      ciudad TEXT NOT NULL,
      gimnasio TEXT NOT NULL DEFAULT '',
      fechaVelada TEXT NOT NULL DEFAULT '',
      lugarVelada TEXT NOT NULL DEFAULT '',
      medioContacto TEXT NOT NULL,
      datoContacto TEXT NOT NULL,
      estado TEXT NOT NULL DEFAULT 'activo',
      moderacion TEXT NOT NULL DEFAULT 'pendiente',
      motivo_rechazo TEXT,
      edit_token TEXT NOT NULL,
      creado TEXT NOT NULL,
      actualizado TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_anuncios_publicos ON anuncios (moderacion, estado, creado);
  `;

const CAMPOS_CLIENTE = [
  "nombre", "sexo", "pesoKg", "categoriaId", "combates", "experienciaId",
  "victorias", "derrotas", "empates", "provincia", "ciudad", "gimnasio",
  "fechaVelada", "lugarVelada", "medioContacto", "datoContacto",
];
const CAMPOS_SERVIDOR = ["id", "estado", "creado", "editToken", "moderacion"];
const ESTADOS = ["activo", "cerrado"];

function esTokenModValido(req, modToken) {
  const t = req.query.token || req.headers["x-mod-token"] || req.body?.modToken;
  return typeof t === "string" && t.length > 0 && t === modToken;
}

function filaPublica(f) {
  if (!f) return null;
  const { edit_token, motivo_rechazo, ...resto } = f;
  return {
    ...resto,
    pesoKg: Number(resto.pesoKg),
    combates: Number(resto.combates),
    victorias: Number(resto.victorias),
    derrotas: Number(resto.derrotas),
    empates: Number(resto.empates),
  };
}

export function createApp({ store, modToken } = {}) {
  if (!store) throw new Error("createApp necesita un store (get/all/run/init).");
  const tokenMod = modToken || process.env.MOD_TOKEN || crypto.randomBytes(16).toString("hex");
  const app = express();
  app.disable("x-powered-by");
  app.use(express.json({ limit: "64kb" }));

  // CORS abierto (tablón público). En producción se puede restringir
  // al dominio de la PWA con la variable CORS_ORIGIN.
  app.use((req, res, next) => {
    const origen = process.env.CORS_ORIGIN || "*";
    res.setHeader("Access-Control-Allow-Origin", origen);
    res.setHeader("Access-Control-Allow-Methods", "GET,POST,PUT,PATCH,DELETE,OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type, X-Edit-Token, X-Mod-Token");
    if (req.method === "OPTIONS") return res.sendStatus(204);
    next();
  });

  // Límite sencillo anti-spam: 20 anuncios por IP y hora, 200 lecturas por IP y minuto.
  // OJO en Vercel: este límite vive en la memoria de cada instancia serverless,
  // así que es orientativo, no un límite global. La moderación previa sigue
  // siendo la protección real contra publicaciones no deseadas.
  const intentos = new Map();
  function limitar(max, ventanaMs) {
    return (req, res, next) => {
      const ahora = Date.now();
      const clave = `${req.ip}:${req.method}:${req.path}`;
      const lista = (intentos.get(clave) || []).filter((t) => ahora - t < ventanaMs);
      lista.push(ahora);
      intentos.set(clave, lista);
      if (lista.length > max) return res.status(429).json({ error: "Demasiadas peticiones. Inténtalo más tarde." });
      next();
    };
  }

  function validarFiltros(q) {
    const errores = [];
    if (q.sexo && !SEXOS.includes(q.sexo)) errores.push("El filtro de sexo no es válido.");
    if (q.categoriaId && !TABLA_PESOS.some((c) => c.id === q.categoriaId)) errores.push("El filtro de categoría no es válido.");
    if (q.experienciaId && !TABLA_EXPERIENCIA.some((e) => e.id === q.experienciaId)) errores.push("El filtro de experiencia no es válido.");
    if (q.provincia && !PROVINCIAS.includes(q.provincia)) errores.push("El filtro de provincia no es válido.");
    return errores;
  }

  // --- Salud ---
  app.get("/salud", async (req, res) => {
    const activos = (await store.get("SELECT COUNT(*) c FROM anuncios WHERE moderacion='aprobado' AND estado='activo'"))?.c ?? 0;
    const pendientes = (await store.get("SELECT COUNT(*) c FROM anuncios WHERE moderacion='pendiente'"))?.c ?? 0;
    res.json({ ok: true, app: "Buscar Boxeadores Amateur", anunciosActivos: activos, pendientes });
  });

  // --- Tablón público: solo aprobados y activos ---
  app.get("/anuncios", limitar(200, 60_000), async (req, res) => {
    const errores = validarFiltros(req.query);
    if (errores.length) return res.status(400).json({ errores });
    const cond = ["moderacion = 'aprobado'", "estado = 'activo'"];
    const params = [];
    if (req.query.sexo) { cond.push("sexo = ?"); params.push(req.query.sexo); }
    if (req.query.categoriaId) { cond.push("categoriaId = ?"); params.push(req.query.categoriaId); }
    if (req.query.provincia) { cond.push("provincia = ?"); params.push(req.query.provincia); }
    if (req.query.experienciaId) { cond.push("experienciaId = ?"); params.push(req.query.experienciaId); }
    if (req.query.texto) {
      cond.push("(nombre LIKE ? OR ciudad LIKE ? OR gimnasio LIKE ? OR lugarVelada LIKE ?)");
      const t = `%${String(req.query.texto).trim()}%`;
      params.push(t, t, t, t);
    }
    const filas = await store.all(`SELECT * FROM anuncios WHERE ${cond.join(" AND ")} ORDER BY creado DESC`, ...params);
    res.json(filas.map(filaPublica));
  });

  app.get("/anuncios/:id", async (req, res) => {
    const f = await store.get("SELECT * FROM anuncios WHERE id = ?", req.params.id);
    if (!f || f.moderacion !== "aprobado") return res.status(404).json({ error: "Anuncio no encontrado." });
    res.json(filaPublica(f));
  });

  // --- Crear: queda pendiente de moderación ---
  app.post("/anuncios", limitar(20, 3_600_000), async (req, res) => {
    const cuerpo = req.body || {};
    const desconocidos = Object.keys(cuerpo).filter((k) => !CAMPOS_CLIENTE.includes(k) && !CAMPOS_SERVIDOR.includes(k));
    if (desconocidos.length) return res.status(400).json({ errores: [`Campos no permitidos: ${desconocidos.join(", ")}.`] });
    const anuncio = {};
    for (const k of CAMPOS_CLIENTE) anuncio[k] = cuerpo[k] ?? "";
    const errores = validarAnuncio(anuncio);
    if (errores.length) return res.status(400).json({ errores });
    const ahora = new Date().toISOString();
    const id = `a-${crypto.randomUUID()}`;
    const editToken = crypto.randomBytes(24).toString("hex");
    await store.run(`INSERT INTO anuncios
      (id, nombre, sexo, pesoKg, categoriaId, combates, experienciaId, victorias, derrotas, empates,
       provincia, ciudad, gimnasio, fechaVelada, lugarVelada, medioContacto, datoContacto,
       estado, moderacion, edit_token, creado, actualizado)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'activo', 'pendiente', ?, ?, ?)`,
      id, anuncio.nombre.trim(), anuncio.sexo, Number(anuncio.pesoKg), anuncio.categoriaId,
      Number(anuncio.combates), anuncio.experienciaId, Number(anuncio.victorias || 0),
      Number(anuncio.derrotas || 0), Number(anuncio.empates || 0), anuncio.provincia,
      String(anuncio.ciudad).trim(), String(anuncio.gimnasio || "").trim(),
      anuncio.fechaVelada || "", String(anuncio.lugarVelada || "").trim(),
      anuncio.medioContacto, String(anuncio.datoContacto).trim(), editToken, ahora, ahora);
    // Guarda este editToken: es la única forma de editar, cerrar o borrar tu anuncio.
    res.status(201).json({
      id, editToken, moderacion: "pendiente", estado: "activo", creado: ahora,
      mensaje: "Anuncio recibido. Queda pendiente de revisión por la moderación y aparecerá en el tablón cuando se apruebe.",
    });
  });

  async function anuncioConToken(req, res, next) {
    const f = await store.get("SELECT * FROM anuncios WHERE id = ?", req.params.id);
    if (!f) return res.status(404).json({ error: "Anuncio no encontrado." });
    const token = req.headers["x-edit-token"] || req.body?.editToken || req.query.editToken;
    if (!token || token !== f.edit_token) return res.status(403).json({ error: "Falta el token de edición de este anuncio." });
    req.anuncio = f;
    next();
  }

  // --- Editar (solo el autor, con su editToken). Vuelve a pendiente de moderación. ---
  app.put("/anuncios/:id", anuncioConToken, async (req, res) => {
    const cuerpo = req.body || {};
    const desconocidos = Object.keys(cuerpo).filter((k) => !CAMPOS_CLIENTE.includes(k) && !CAMPOS_SERVIDOR.includes(k) && k !== "editToken");
    if (desconocidos.length) return res.status(400).json({ errores: [`Campos no permitidos: ${desconocidos.join(", ")}.`] });
    const anuncio = {};
    for (const k of CAMPOS_CLIENTE) anuncio[k] = cuerpo[k] ?? req.anuncio[k];
    const errores = validarAnuncio(anuncio);
    if (errores.length) return res.status(400).json({ errores });
    const ahora = new Date().toISOString();
    await store.run(`UPDATE anuncios SET nombre=?, sexo=?, pesoKg=?, categoriaId=?, combates=?, experienciaId=?,
      victorias=?, derrotas=?, empates=?, provincia=?, ciudad=?, gimnasio=?, fechaVelada=?, lugarVelada=?,
      medioContacto=?, datoContacto=?, moderacion='pendiente', actualizado=? WHERE id=?`,
      String(anuncio.nombre).trim(), anuncio.sexo, Number(anuncio.pesoKg), anuncio.categoriaId,
      Number(anuncio.combates), anuncio.experienciaId, Number(anuncio.victorias || 0),
      Number(anuncio.derrotas || 0), Number(anuncio.empates || 0), anuncio.provincia,
      String(anuncio.ciudad).trim(), String(anuncio.gimnasio || "").trim(),
      anuncio.fechaVelada || "", String(anuncio.lugarVelada || "").trim(),
      anuncio.medioContacto, String(anuncio.datoContacto).trim(), ahora, req.params.id);
    const f = await store.get("SELECT * FROM anuncios WHERE id = ?", req.params.id);
    res.json({ ...filaPublica(f), mensaje: "Anuncio actualizado. Vuelve a quedar pendiente de revisión." });
  });

  // --- Marcar "Rival encontrado" (cerrado) o reactivar (solo el autor) ---
  app.patch("/anuncios/:id/estado", anuncioConToken, async (req, res) => {
    const estado = req.body?.estado;
    if (!ESTADOS.includes(estado)) return res.status(400).json({ error: "El estado debe ser 'activo' o 'cerrado'." });
    await store.run("UPDATE anuncios SET estado = ?, actualizado = ? WHERE id = ?", estado, new Date().toISOString(), req.params.id);
    res.json(filaPublica(await store.get("SELECT * FROM anuncios WHERE id = ?", req.params.id)));
  });

  // --- Borrar (solo el autor) ---
  app.delete("/anuncios/:id", anuncioConToken, async (req, res) => {
    await store.run("DELETE FROM anuncios WHERE id = ?", req.params.id);
    res.json({ ok: true, mensaje: "Anuncio eliminado." });
  });

  // --- Moderación ---
  function exigirMod(req, res, next) {
    if (!esTokenModValido(req, tokenMod)) return res.status(403).json({ error: "Token de moderación no válido." });
    next();
  }

  app.get("/moderacion/pendientes", exigirMod, async (req, res) => {
    const filas = await store.all("SELECT * FROM anuncios WHERE moderacion = 'pendiente' ORDER BY creado ASC");
    res.json(filas.map(filaPublica));
  });

  app.post("/anuncios/:id/aprobar", exigirMod, async (req, res) => {
    const f = await store.get("SELECT * FROM anuncios WHERE id = ?", req.params.id);
    if (!f) return res.status(404).json({ error: "Anuncio no encontrado." });
    await store.run("UPDATE anuncios SET moderacion='aprobado', actualizado=? WHERE id=?", new Date().toISOString(), req.params.id);
    res.json(filaPublica(await store.get("SELECT * FROM anuncios WHERE id = ?", req.params.id)));
  });

  app.post("/anuncios/:id/rechazar", exigirMod, async (req, res) => {
    const f = await store.get("SELECT * FROM anuncios WHERE id = ?", req.params.id);
    if (!f) return res.status(404).json({ error: "Anuncio no encontrado." });
    const motivo = String(req.body?.motivo || "").trim().slice(0, 200);
    await store.run("UPDATE anuncios SET moderacion='rechazado', motivo_rechazo=?, actualizado=? WHERE id=?",
      motivo || null, new Date().toISOString(), req.params.id);
    res.json(filaPublica(await store.get("SELECT * FROM anuncios WHERE id = ?", req.params.id)));
  });

  // Panel sencillo de moderación (HTML sin dependencias externas).
  app.get("/moderacion", (req, res) => {
    res.type("html").send(`<!doctype html><html lang="es"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Moderación — Buscar Boxeadores Amateur</title>
<style>body{font-family:system-ui,sans-serif;max-width:720px;margin:2rem auto;padding:0 1rem}article{border:1px solid #ccc;border-radius:8px;padding:1rem;margin:1rem 0}button{margin-right:.5rem;padding:.5rem 1rem}</style>
</head><body><h1>Moderación — Buscar Boxeadores Amateur</h1>
<p>Los anuncios nuevos quedan pendientes hasta que se aprueban. Pega aquí tu token de moderación (variable MOD_TOKEN del servidor).</p>
<p><label>Token de moderación <input id="token" type="password" size="40"></label>
<button id="cargar">Ver pendientes</button></p>
<p id="estado"></p><div id="lista"></div>
<script>
const $=id=>document.getElementById(id);
// En Vercel la API vive bajo /api; en local, en la raíz.
const API=location.pathname.startsWith("/api/")?"/api":"";
async function cargar(){
  const t=$("token").value.trim();
  const r=await fetch(API+"/moderacion/pendientes?token="+encodeURIComponent(t));
  if(!r.ok){$("estado").textContent="Token no válido.";return;}
  const lista=await r.json();
  $("estado").textContent=lista.length+" anuncios pendientes.";
  $("lista").innerHTML=lista.map(a=>'<article><h3>'+a.nombre+' — '+a.categoriaId+' · '+a.pesoKg+' kg · '+a.experienciaId+'</h3><p>'+a.sexo+' · '+a.ciudad+', '+a.provincia+' · '+a.combates+' combates ('+a.victorias+'V '+a.derrotas+'D '+a.empates+'E)</p><p>Contacto: '+a.medioContacto+': '+a.datoContacto+'</p><button data-accion="aprobar" data-id="'+a.id+'">Aprobar</button><button data-accion="rechazar" data-id="'+a.id+'">Rechazar</button></article>').join("")||"<p>No hay pendientes.</p>";
}
$("cargar").onclick=cargar;
$("lista").onclick=async ev=>{
  const b=ev.target.closest("button[data-accion]"); if(!b) return;
  const t=$("token").value.trim();
  await fetch(API+"/anuncios/"+b.dataset.id+"/"+b.dataset.accion,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({modToken:t})});
  cargar();
};
</script></body></html>`);
  });

  app.use((req, res) => res.status(404).json({ error: "Ruta no encontrada." }));
  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    if (err?.type === "entity.parse.failed") return res.status(400).json({ errores: ["El cuerpo no es JSON válido."] });
    console.error(err);
    res.status(500).json({ error: "Error interno del servidor." });
  });

  return { app, modToken: tokenMod };
}
