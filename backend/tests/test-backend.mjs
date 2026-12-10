// Tests del backend: arranca el servidor en un puerto efímero con una base
// temporal y comprueba el flujo completo (crear → pendiente → aprobar → listar,
// rechazo de valores inválidos, edición/cierre/borrado con editToken).
//   cd backend && npm test
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { crearServidor } from "../server.js";

const MOD_TOKEN = "token-de-prueba-moderacion";
const DIR = fs.mkdtempSync(path.join(os.tmpdir(), "boxeo-backend-"));
const DB = path.join(DIR, "test.db");

let base, server;
before(async () => {
  const { app } = crearServidor({ dbPath: DB, modToken: MOD_TOKEN });
  server = app.listen(0, "127.0.0.1");
  await new Promise((r) => server.on("listening", r));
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
  const r = await fetch(`${base}/anuncios`, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify(cuerpo),
  });
  return { estado: r.status, cuerpo: await r.json() };
}

test("salud responde", async () => {
  const r = await fetch(`${base}/salud`);
  assert.equal(r.status, 200);
  assert.equal((await r.json()).ok, true);
});

test("crear queda pendiente y no se publica hasta aprobar", async () => {
  const { estado, cuerpo } = await postAnuncio(valido());
  assert.equal(estado, 201);
  assert.equal(cuerpo.moderacion, "pendiente");
  assert.ok(cuerpo.editToken);

  const lista = await (await fetch(`${base}/anuncios`)).json();
  assert.equal(lista.length, 0, "un pendiente no debe aparecer en el tablón público");

  const pendientes = await (await fetch(`${base}/moderacion/pendientes?token=${MOD_TOKEN}`)).json();
  assert.equal(pendientes.length, 1);

  const apr = await fetch(`${base}/anuncios/${cuerpo.id}/aprobar`, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ modToken: MOD_TOKEN }),
  });
  assert.equal(apr.status, 200);

  const lista2 = await (await fetch(`${base}/anuncios`)).json();
  assert.equal(lista2.length, 1);
  assert.equal(lista2[0].nombre, "Boxeadora de prueba");
  assert.equal(lista2[0].moderacion, "aprobado");
});

test("valores fuera de las listas cerradas se rechazan", async () => {
  for (const cambio of [
    { sexo: "Otro" },
    { categoriaId: "inventada" },
    { experienciaId: "profesional" },
    { provincia: "París" },
    { medioContacto: "Señales de humo" },
    { medioContacto: "WhatsApp", datoContacto: "no-es-un-telefono" },
    { pesoKg: 200 },
    { victorias: 9 },
  ]) {
    const { estado, cuerpo } = await postAnuncio({ ...valido(), ...cambio });
    assert.equal(estado, 400, JSON.stringify(cambio));
    assert.ok(cuerpo.errores?.length > 0);
  }
  const lista = await (await fetch(`${base}/anuncios`)).json();
  assert.equal(lista.length, 1, "los rechazos no deben crear anuncios");
});

test("filtros con valores inválidos se rechazan; filtros válidos filtran", async () => {
  const mala = await fetch(`${base}/anuncios?sexo=Otro`);
  assert.equal(mala.status, 400);
  const lista = await (await fetch(`${base}/anuncios?provincia=Valencia`)).json();
  assert.equal(lista.length, 1);
  const vacia = await (await fetch(`${base}/anuncios?provincia=Madrid`)).json();
  assert.equal(vacia.length, 0);
});

test("editar, cerrar y borrar solo con el editToken; editar vuelve a pendiente", async () => {
  const { cuerpo } = await postAnuncio({ ...valido(), nombre: "Segunda de prueba", ciudad: "Gandia" });
  const id = cuerpo.id;

  const sinToken = await fetch(`${base}/anuncios/${id}`, {
    method: "PUT", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...valido(), nombre: "Intrusa" }),
  });
  assert.equal(sinToken.status, 403);

  const edit = await fetch(`${base}/anuncios/${id}`, {
    method: "PUT", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...valido(), nombre: "Segunda editada", ciudad: "Gandia", editToken: cuerpo.editToken }),
  });
  assert.equal(edit.status, 200);
  assert.equal((await edit.json()).moderacion, "pendiente");

  const lista = await (await fetch(`${base}/anuncios`)).json();
  assert.equal(lista.length, 1, "al editar, el anuncio vuelve a pendiente y sale del tablón");

  await fetch(`${base}/anuncios/${id}/aprobar`, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ modToken: MOD_TOKEN }),
  });
  const cerrado = await fetch(`${base}/anuncios/${id}/estado`, {
    method: "PATCH", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ estado: "cerrado", editToken: cuerpo.editToken }),
  });
  assert.equal(cerrado.status, 200);
  assert.equal((await cerrado.json()).estado, "cerrado");

  const lista2 = await (await fetch(`${base}/anuncios`)).json();
  assert.equal(lista2.length, 1, "un cerrado no aparece en el tablón de activos");

  const borrado = await fetch(`${base}/anuncios/${id}`, {
    method: "DELETE", headers: { "X-Edit-Token": cuerpo.editToken },
  });
  assert.equal(borrado.status, 200);
  const lista3 = await (await fetch(`${base}/anuncios`)).json();
  assert.equal(lista3.length, 1);
});

test("aprobar sin token de moderación se rechaza", async () => {
  const { cuerpo } = await postAnuncio({ ...valido(), nombre: "Tercera de prueba" });
  const r = await fetch(`${base}/anuncios/${cuerpo.id}/aprobar`, { method: "POST" });
  assert.equal(r.status, 403);
});
