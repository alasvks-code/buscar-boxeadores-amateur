// Tests de la lógica (Node, sin navegador): node --test tests/test-logic.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  categoriaPorPeso, experienciaPorCombates, validarAnuncio, filtrarAnuncios,
  TABLA_PESOS, TABLA_EXPERIENCIA,
} from "../web/logic.js";

const anuncioValido = () => ({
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
  estado: "activo",
});

test("tabla de pesos: 13 categorías, 48 kg -> mínimo, 63,5 -> superligero, 95 -> superpesado", () => {
  assert.equal(TABLA_PESOS.length, 13);
  assert.equal(categoriaPorPeso(48).id, "minimo");
  assert.equal(categoriaPorPeso(63.5).id, "superligero");
  assert.equal(categoriaPorPeso(95).id, "superpesado");
  assert.equal(categoriaPorPeso(60).nombre, "Peso ligero");
});

test("tabla de experiencia: 0 -> debutante, 2 -> 1-3, 5 -> 4-8, 20 -> 16-25", () => {
  assert.equal(TABLA_EXPERIENCIA.length, 6);
  assert.equal(experienciaPorCombates(0).id, "debutante");
  assert.equal(experienciaPorCombates(2).id, "1-3");
  assert.equal(experienciaPorCombates(5).id, "4-8");
  assert.equal(experienciaPorCombates(20).id, "16-25");
  assert.equal(experienciaPorCombates(30).id, "mas-25");
});

test("validarAnuncio: anuncio válido no tiene errores; sexo/categoría/experiencia libres se rechazan", () => {
  assert.deepEqual(validarAnuncio(anuncioValido()), []);
  const a = anuncioValido(); a.sexo = "Otro";
  assert.ok(validarAnuncio(a).length > 0);
  const b = anuncioValido(); b.categoriaId = "inventada";
  assert.ok(validarAnuncio(b).some((e) => e.includes("categoría")));
  const c = anuncioValido(); c.experienciaId = "profesional";
  assert.ok(validarAnuncio(c).some((e) => e.includes("experiencia")));
  const d = anuncioValido(); d.provincia = "París";
  assert.ok(validarAnuncio(d).some((e) => e.includes("provincia")));
  const e = anuncioValido(); e.medioContacto = "WhatsApp"; e.datoContacto = "no-es-un-telefono";
  assert.ok(validarAnuncio(e).length > 0);
  const f = anuncioValido(); f.victorias = 9;
  assert.ok(validarAnuncio(f).some((e2) => e2.includes("Victorias")));
});

test("filtrarAnuncios: por sexo, categoría, provincia, experiencia y texto", () => {
  const lista = [
    { ...anuncioValido(), nombre: "Ana", sexo: "Femenino", categoriaId: "ligero", provincia: "Valencia", experienciaId: "4-8", estado: "activo" },
    { ...anuncioValido(), nombre: "Luis", sexo: "Masculino", categoriaId: "medio", provincia: "Madrid", experienciaId: "debutante", estado: "activo" },
    { ...anuncioValido(), nombre: "Marta", sexo: "Femenino", categoriaId: "ligero", provincia: "Madrid", experienciaId: "4-8", estado: "cerrado" },
  ];
  assert.equal(filtrarAnuncios(lista, { soloActivos: true }).length, 2);
  assert.equal(filtrarAnuncios(lista, { sexo: "Femenino", soloActivos: true }).length, 1);
  assert.equal(filtrarAnuncios(lista, { provincia: "Madrid" }).length, 2);
  assert.equal(filtrarAnuncios(lista, { experienciaId: "debutante" }).length, 1);
  assert.equal(filtrarAnuncios(lista, { texto: "ana" }).length, 1);
  assert.equal(filtrarAnuncios(lista, { texto: "sin coincidencias" }).length, 0);
});
