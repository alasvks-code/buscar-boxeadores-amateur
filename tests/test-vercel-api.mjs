// Tests de la versión Vercel: ejercitan el handler real de api/ (el mismo
// que Vercel ejecuta) contra una base libSQL local en un archivo temporal
// (TURSO_DATABASE_URL=file:...). No tocan Vercel de verdad ni ninguna cuenta.
//   npm test   (desde la raíz del proyecto)
// Flujo: crear → pendiente (no se publica) → aprobar → listar, rechazo de
// valores fuera de las listas cerradas, editar/cerrar/borrar con editToken.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import http from "node:http";

const MOD_TOKEN = "test-mod-token-vercel";
const DIR = fs.mkdtempSync(path.join(os.tmpdir(), "boxeo-vercel-"));
const DB_URL = `file:${path.join(DIR, "test.db")}`;
process.env.TURSO_DATABASE_URL = DB_URL;
process.env.MOD_TOKEN = MOD_TOKEN;

const { default: handler } = await import("../api/[...ruta].js");

let server, base;
before(async () => {
  server = http.createServer(handler);
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  base = `http://127.0.0.1:${server.address().port}`;
});
after(async () => {
  await new Promise((r) => server.close(r));
  fs.rmSync(DIR, { recursive: true, force: true });
});

const valido = () => ({
  nombre: "Boxeadora de prueba",
  sexo: "Femenino",
  pesoKg: 60,
  categoriaId: "ligero",
  combates: 5,
  experienciaId: "4-8",
  victorias: 4, derrotas: 1, empates: 0,
  provincia: "Valencia",
  ciudad: "Valencia",
  gimnasio: "Club de prueba",
  fechaVelada: "2027-03-15",
  lugarVelada: "Pabellón de prueba",
  medioContacto: "WhatsApp",
  datoContacto: "+34 600 123 456",
});

async function postAnuncio(cuerpo) {
  const r = await fetch(`${base}/api/anuncios`, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify(cuerpo),
  });
  return { estado: r.status, cuerpo: await r.json() };
}

test("la raíz /api responde con el estado (salud)", async () => {
  const r = await fetch(`${base}/api`);
  assert.equal(r.status, 200);
  const j = await r.json();
  assert.equal(j.ok, true);
  assert.equal(j.app, "Buscar Boxeadores Amateur");
});

test("crear queda pendiente y no se publica hasta aprobar", async () => {
  const { estado, cuerpo } = await postAnuncio(valido());
  assert.equal(estado, 201);
  assert.equal(cuerpo.moderacion, "pendiente");
  assert.ok(cuerpo.editToken);

  const lista = await (await fetch(`${base}/api/anuncios`)).json();
  assert.equal(lista.length, 0, "un pendiente no debe aparecer en el tablón público");

  const sinToken = await fetch(`${base}/api/anuncios/${cuerpo.id}/aprobar`, { method: "POST" });
  assert.equal(sinToken.status, 403, "aprobar sin token se rechaza");

  const apr = await fetch(`${base}/api/anuncios/${cuerpo.id}/aprobar`, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ modToken: MOD_TOKEN }),
  });
  assert.equal(apr.status, 200);

  const lista2 = await (await fetch(`${base}/api/anuncios`)).json();
  assert.equal(lista2.length, 1);
  assert.equal(lista2[0].nombre, "Boxeadora de prueba");
});

test("valores fuera de las listas cerradas se rechazan", async () => {
  for (const cambio of [
    { sexo: "Otro" },
    { categoriaId: "inventada" },
    { experienciaId: "profesional" },
    { provincia: "París" },
    { medioContacto: "Señales de humo" },
    { pesoKg: 200 },
    { victorias: 9 },
  ]) {
    const { estado, cuerpo } = await postAnuncio({ ...valido(), ...cambio });
    assert.equal(estado, 400, JSON.stringify(cambio));
    assert.ok(cuerpo.errores?.length > 0);
  }
  const lista = await (await fetch(`${base}/api/anuncios`)).json();
  assert.equal(lista.length, 1, "los rechazos no deben crear anuncios");
});

test("filtros con valores inválidos se rechazan", async () => {
  const mala = await fetch(`${base}/api/anuncios?sexo=Otro`);
  assert.equal(mala.status, 400);
});

test("editar, cerrar y borrar solo con el editToken; editar vuelve a pendiente", async () => {
  const { cuerpo } = await postAnuncio({ ...valido(), nombre: "Segunda de prueba", ciudad: "Gandia" });
  const id = cuerpo.id;

  const sinToken = await fetch(`${base}/api/anuncios/${id}`, {
    method: "PUT", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...valido(), nombre: "Intrusa" }),
  });
  assert.equal(sinToken.status, 403);

  const edit = await fetch(`${base}/api/anuncios/${id}`, {
    method: "PUT", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...valido(), nombre: "Segunda editada", ciudad: "Gandia", editToken: cuerpo.editToken }),
  });
  assert.equal(edit.status, 200);
  assert.equal((await edit.json()).moderacion, "pendiente");

  await fetch(`${base}/api/anuncios/${id}/aprobar`, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ modToken: MOD_TOKEN }),
  });
  const cerrado = await fetch(`${base}/api/anuncios/${id}/estado`, {
    method: "PATCH", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ estado: "cerrado", editToken: cuerpo.editToken }),
  });
  assert.equal(cerrado.status, 200);
  assert.equal((await cerrado.json()).estado, "cerrado");

  const borrado = await fetch(`${base}/api/anuncios/${id}`, {
    method: "DELETE", headers: { "X-Edit-Token": cuerpo.editToken },
  });
  assert.equal(borrado.status, 200);
  const lista = await (await fetch(`${base}/api/anuncios`)).json();
  assert.equal(lista.length, 1);
});

test("el panel de moderación se sirve en /api/moderacion", async () => {
  const r = await fetch(`${base}/api/moderacion`);
  assert.equal(r.status, 200);
  const html = await r.text();
  assert.match(html, /Moderación/);
  // En Vercel el panel cuelga de /api: sus llamadas deben llevar el prefijo.
  assert.match(html, /location\.pathname\.startsWith\("\/api\/"\)/);
  assert.match(html, /API\+"\/moderacion\/pendientes/);
  assert.match(html, /API\+"\/anuncios\/"/);
});

test("las rutas de varios segmentos funcionan con sus archivos propios de Vercel", async () => {
  // En los despliegues por zip de Vercel, el catch-all api/[...ruta].js no
  // recibe rutas de varios segmentos (devuelve el 404 de la plataforma), así
  // que cada una tiene su archivo en api/. Se comprueba que esos archivos
  // sirven la misma ruta que el handler general.
  const pendientes = (await import("../api/moderacion/pendientes.js")).default;
  const porId = (await import("../api/anuncios/[id].js")).default;

  const sirve = async (handler) => {
    const s = http.createServer(handler);
    await new Promise((r) => s.listen(0, "127.0.0.1", r));
    return { s, base: `http://127.0.0.1:${s.address().port}` };
  };
  const a = await sirve(pendientes);
  const b = await sirve(porId);
  try {
    const p = await fetch(`${a.base}/api/moderacion/pendientes?token=${MOD_TOKEN}`);
    assert.equal(p.status, 200, "pendientes con token válido");
    assert.deepEqual(await p.json(), []);

    const sin = await fetch(`${a.base}/api/moderacion/pendientes?token=malo`);
    assert.equal(sin.status, 403, "pendientes con token malo se rechaza");

    const { cuerpo } = await postAnuncio(valido());
    const apr = await fetch(`${b.base}/api/anuncios/${cuerpo.id}/aprobar`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ modToken: MOD_TOKEN }),
    });
    assert.equal(apr.status, 200, "aprobar por el archivo [id].js");
    const uno = await fetch(`${b.base}/api/anuncios/${cuerpo.id}`);
    assert.equal(uno.status, 200, "ver un anuncio por el archivo [id].js");
    assert.equal((await uno.json()).nombre, "Boxeadora de prueba");
  } finally {
    await new Promise((r) => a.s.close(r));
    await new Promise((r) => b.s.close(r));
  }
});
