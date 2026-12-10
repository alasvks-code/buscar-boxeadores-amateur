import {
  SEXOS, MEDIOS_CONTACTO, TABLA_PESOS, TABLA_EXPERIENCIA, PROVINCIAS,
  categoriaPorPeso, experienciaPorCombates, validarAnuncio, filtrarAnuncios, enlaceContacto,
} from "./logic.js";

const CLAVE = "buscar-boxeadores-amateur-v1";
const CLAVE_TOKENS = "buscar-boxeadores-amateur-tokens-v1";
const CLAVE_PENDIENTES = "buscar-boxeadores-amateur-pendientes-v1";
const $ = (id) => document.getElementById(id);
const API_URL = (window.BOXEO_CONFIG && window.BOXEO_CONFIG.API_URL) || "";

// --- Almacenamiento ---
// Sin backend: todo en localStorage (comportamiento original).
// Con backend (API_URL): el tablón público viene del servidor (solo anuncios
// aprobados y activos). Los anuncios propios pendientes de moderación se
// guardan además en localStorage, para que quien los publicó los vea con el
// aviso "Pendiente de revisión" hasta que se aprueben. El token de edición
// de cada anuncio propio también se guarda en este dispositivo.
function cargarLocal() {
  try { return JSON.parse(localStorage.getItem(CLAVE) || "[]"); } catch { return []; }
}
function guardarLocal(lista) { localStorage.setItem(CLAVE, JSON.stringify(lista)); }
function cargarTokens() {
  try { return JSON.parse(localStorage.getItem(CLAVE_TOKENS) || "{}"); } catch { return {}; }
}
function guardarTokens() { localStorage.setItem(CLAVE_TOKENS, JSON.stringify(tokens)); }
function cargarPendientes() {
  try { return JSON.parse(localStorage.getItem(CLAVE_PENDIENTES) || "[]"); } catch { return []; }
}
function guardarPendientes() { localStorage.setItem(CLAVE_PENDIENTES, JSON.stringify(misPendientes)); }

async function cargarAnuncios() {
  if (API_URL) {
    try {
      const r = await fetch(API_URL + "/anuncios");
      if (r.ok) return await r.json();
    } catch { /* sin conexión al backend: se usa lo local */ }
  }
  return cargarLocal();
}

let anuncios = [];
let misPendientes = [];
let tokens = cargarTokens();
let editandoId = null;

function rellenarTablas() {
  $("tabla-pesos").querySelector("tbody").innerHTML = TABLA_PESOS.map((c) =>
    `<tr><td>${c.nombre}</td><td>${c.rango}</td></tr>`).join("");
  $("tabla-experiencia").querySelector("tbody").innerHTML = TABLA_EXPERIENCIA.map((e) =>
    `<tr><td>${e.nombre}</td><td>${e.etiqueta}</td></tr>`).join("");
  $("provincia").innerHTML = `<option value="">Elige…</option>` + PROVINCIAS.map((p) => `<option>${p}</option>`).join("");
  $("f-provincia").innerHTML = `<option value="">Todas</option>` + PROVINCIAS.map((p) => `<option>${p}</option>`).join("");
  $("f-categoria").innerHTML = `<option value="">Todas</option>` + TABLA_PESOS.map((c) => `<option value="${c.id}">${c.nombre} (${c.rango})</option>`).join("");
  $("f-experiencia").innerHTML = `<option value="">Todas</option>` + TABLA_EXPERIENCIA.map((e) => `<option value="${e.id}">${e.etiqueta}</option>`).join("");
  $("botones-peso").innerHTML = TABLA_PESOS.map((c) =>
    `<button type="button" data-categoria="${c.id}" aria-pressed="false">${c.nombre}</button>`).join("");
  $("botones-peso").addEventListener("click", (ev) => {
    const b = ev.target.closest("button[data-categoria]");
    if (!b) return;
    const cat = TABLA_PESOS.find((c) => c.id === b.dataset.categoria);
    // Al elegir la categoría, se sugiere un peso dentro de su rango.
    const peso = cat.maxKg === Infinity ? 95 : cat.maxKg;
    $("pesoKg").value = peso;
    actualizarAuto();
  });
}

function actualizarAuto() {
  const cat = categoriaPorPeso($("pesoKg").value);
  $("categoria-auto").textContent = cat ? `${cat.nombre} (${cat.rango})` : "—";
  document.querySelectorAll("#botones-peso button").forEach((b) => b.setAttribute("aria-pressed", String(cat && b.dataset.categoria === cat.id)));
  const exp = experienciaPorCombates($("combates").value);
  $("experiencia-auto").textContent = exp ? exp.etiqueta : "—";
}

function leerFormulario() {
  return {
    id: editandoId || ("a-" + Date.now().toString(36)),
    nombre: $("nombre").value.trim(),
    sexo: $("sexo").value,
    pesoKg: Number($("pesoKg").value),
    categoriaId: categoriaPorPeso($("pesoKg").value)?.id,
    combates: Number($("combates").value),
    experienciaId: experienciaPorCombates($("combates").value)?.id,
    victorias: Number($("victorias").value || 0),
    derrotas: Number($("derrotas").value || 0),
    empates: Number($("empates").value || 0),
    provincia: $("provincia").value,
    ciudad: $("ciudad").value.trim(),
    gimnasio: $("gimnasio").value.trim(),
    fechaVelada: $("fechaVelada").value,
    lugarVelada: $("lugarVelada").value.trim(),
    medioContacto: $("medioContacto").value,
    datoContacto: $("datoContacto").value.trim(),
    estado: "activo",
    creado: new Date().toISOString(),
  };
}

function pintar() {
  const filtros = {
    texto: $("f-texto").value, sexo: $("f-sexo").value, categoriaId: $("f-categoria").value,
    provincia: $("f-provincia").value, experienciaId: $("f-experiencia").value, soloActivos: true,
  };
  const publicos = filtrarAnuncios(anuncios, filtros);
  const pendientes = filtrarAnuncios(misPendientes, filtros);
  const lista = [...pendientes, ...publicos];
  $("contador").textContent = `${publicos.length} anuncios activos` +
    (pendientes.length ? ` · ${pendientes.length} pendiente(s) de revisión (solo los ves tú)` : "");
  if (!lista.length) {
    $("lista").innerHTML = "<p><strong>Ningún anuncio coincide.</strong> Prueba a quitar algún filtro o publica el primer anuncio.</p>";
    return;
  }
  $("lista").innerHTML = lista.map((a) => {
    const cat = TABLA_PESOS.find((c) => c.id === a.categoriaId);
    const exp = TABLA_EXPERIENCIA.find((e) => e.id === a.experienciaId);
    return `<article class="card">
      <h3>${esc(a.nombre)} — ${esc(cat?.nombre || "")}</h3>
      <p><span class="pill">${esc(a.sexo)}</span><span class="pill">${a.pesoKg} kg</span><span class="pill">${esc(exp?.etiqueta || "")}</span><span class="pill">${esc(a.provincia)}</span>${a.moderacion === "pendiente" ? `<span class="pill">Pendiente de revisión</span>` : ""}</p>
      <p>Récord: ${a.combates} combates · ${a.victorias} victorias · ${a.derrotas} derrotas · ${a.empates} empates</p>
      <p>${esc(a.ciudad)}${a.gimnasio ? " · " + esc(a.gimnasio) : ""}${a.fechaVelada ? " · Velada: " + esc(a.fechaVelada) : ""}${a.lugarVelada ? " en " + esc(a.lugarVelada) : ""}</p>
      <p><strong>¿Dónde te contactan?</strong> ${esc(a.medioContacto)}: ${esc(a.datoContacto)}</p>
      <p><a class="contactar" href="${enlaceContacto(a.medioContacto, a.datoContacto)}">Contactar por ${esc(a.medioContacto)}</a></p>
      <p>
        <button class="secundario" data-accion="compartir" data-id="${a.id}">Compartir anuncio</button>
        <button class="secundario" data-accion="cerrar" data-id="${a.id}">Rival encontrado</button>
        <button class="secundario" data-accion="editar" data-id="${a.id}">Editar</button>
        <button class="secundario" data-accion="eliminar" data-id="${a.id}">Eliminar</button>
      </p>
    </article>`;
  }).join("");
}
function esc(s) { return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); }

$("form-anuncio").addEventListener("submit", async (ev) => {
  ev.preventDefault();
  const a = leerFormulario();
  const errores = validarAnuncio(a);
  if (errores.length) { $("errores").textContent = errores.join(" "); return; }
  $("errores").textContent = "";
  const esEdicion = !!editandoId;

  if (API_URL) {
    try {
      if (esEdicion) {
        const token = tokens[a.id] || "";
        const r = await fetch(API_URL + "/anuncios/" + encodeURIComponent(a.id), {
          method: "PUT", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...a, editToken: token }),
        });
        if (!r.ok) {
          const e = await r.json().catch(() => ({}));
          throw new Error((e.errores || [e.error || "No se pudo guardar en el servidor."]).join(" "));
        }
        const actualizado = await r.json();
        anuncios = anuncios.filter((x) => x.id !== a.id);
        misPendientes = misPendientes.filter((x) => x.id !== a.id);
        misPendientes.unshift({ ...actualizado, moderacion: "pendiente" });
        guardarPendientes();
        alert("Anuncio actualizado. Vuelve a quedar pendiente de revisión.");
      } else {
        const r = await fetch(API_URL + "/anuncios", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify(a),
        });
        if (!r.ok) {
          const e = await r.json().catch(() => ({}));
          throw new Error((e.errores || [e.error || "No se pudo guardar en el servidor."]).join(" "));
        }
        const creado = await r.json();
        tokens[creado.id] = creado.editToken;
        guardarTokens();
        misPendientes.unshift({ ...a, id: creado.id, moderacion: "pendiente", estado: "activo" });
        guardarPendientes();
        alert("Anuncio enviado. Queda pendiente de revisión y aparecerá en el tablón cuando se apruebe.");
      }
    } catch (e) {
      // Sin conexión al backend: se guarda solo en este dispositivo.
      const i = anuncios.findIndex((x) => x.id === a.id);
      if (i >= 0) anuncios[i] = { ...anuncios[i], ...a }; else anuncios.unshift(a);
      guardarLocal(anuncios);
      alert("No se pudo contactar con el servidor. El anuncio se ha guardado solo en este dispositivo. (" + e.message + ")");
    }
  } else {
    const i = anuncios.findIndex((x) => x.id === a.id);
    if (i >= 0) anuncios[i] = { ...anuncios[i], ...a }; else anuncios.unshift(a);
    guardarLocal(anuncios);
  }
  editandoId = null;
  ev.target.reset();
  actualizarAuto();
  pintar();
});
$("btn-limpiar").addEventListener("click", () => { $("form-anuncio").reset(); editandoId = null; actualizarAuto(); });
["pesoKg", "combates"].forEach((id) => $(id).addEventListener("input", actualizarAuto));
["f-texto", "f-sexo", "f-categoria", "f-provincia", "f-experiencia"].forEach((id) => $(id).addEventListener("input", pintar));
$("lista").addEventListener("click", async (ev) => {
  const b = ev.target.closest("button[data-accion]");
  if (!b) return;
  const a = anuncios.find((x) => x.id === b.dataset.id) || misPendientes.find((x) => x.id === b.dataset.id);
  if (!a) return;
  const token = tokens[a.id];
  if (b.dataset.accion === "eliminar" && confirm("¿Eliminar este anuncio?")) {
    if (API_URL && token) {
      const r = await fetch(API_URL + "/anuncios/" + encodeURIComponent(a.id), { method: "DELETE", headers: { "X-Edit-Token": token } });
      if (!r.ok) { alert("No se pudo eliminar en el servidor."); return; }
      delete tokens[a.id];
      guardarTokens();
    }
    anuncios = anuncios.filter((x) => x.id !== a.id);
    misPendientes = misPendientes.filter((x) => x.id !== a.id);
    guardarPendientes();
    guardarLocal(anuncios);
  } else if (b.dataset.accion === "cerrar") {
    if (API_URL && token) {
      const r = await fetch(API_URL + "/anuncios/" + encodeURIComponent(a.id) + "/estado", {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ estado: "cerrado", editToken: token }),
      });
      if (!r.ok) { alert("No se pudo marcar como cerrado en el servidor."); return; }
      anuncios = anuncios.filter((x) => x.id !== a.id);
      misPendientes = misPendientes.filter((x) => x.id !== a.id);
      guardarPendientes();
      guardarLocal(anuncios);
    } else if (misPendientes.some((x) => x.id === a.id)) {
      misPendientes = misPendientes.filter((x) => x.id !== a.id);
      guardarPendientes();
    } else {
      a.estado = "cerrado";
      guardarLocal(anuncios);
    }
  } else if (b.dataset.accion === "editar") {
    editandoId = a.id;
    $("nombre").value = a.nombre; $("sexo").value = a.sexo; $("pesoKg").value = a.pesoKg;
    $("combates").value = a.combates; $("victorias").value = a.victorias; $("derrotas").value = a.derrotas;
    $("empates").value = a.empates; $("provincia").value = a.provincia; $("ciudad").value = a.ciudad;
    $("gimnasio").value = a.gimnasio || ""; $("fechaVelada").value = a.fechaVelada || "";
    $("lugarVelada").value = a.lugarVelada || ""; $("medioContacto").value = a.medioContacto;
    $("datoContacto").value = a.datoContacto;
    actualizarAuto();
    $("form-anuncio").scrollIntoView({ behavior: "smooth" });
    return;
  } else if (b.dataset.accion === "compartir") {
    const url = location.origin + location.pathname + "#anuncio=" + btoa(unescape(encodeURIComponent(JSON.stringify(a)))).replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "");
    await navigator.clipboard?.writeText(url).catch(() => {});
    alert("Enlace del anuncio copiado. Quien lo abra podrá añadirlo a su tablón.");
    return;
  }
  pintar();
});
$("btn-exportar").addEventListener("click", () => {
  const blob = new Blob([JSON.stringify([...misPendientes, ...anuncios], null, 2)], { type: "application/json" });
  const u = URL.createObjectURL(blob);
  const l = document.createElement("a"); l.href = u; l.download = "anuncios-boxeo-amateur.json"; l.click();
  URL.revokeObjectURL(u);
});
$("btn-importar").addEventListener("click", () => $("input-importar").click());
$("input-importar").addEventListener("change", async (ev) => {
  const f = ev.target.files[0];
  if (!f) return;
  try {
    const lista = JSON.parse(await f.text());
    const validos = lista.filter((a) => validarAnuncio(a).length === 0);
    if (API_URL) {
      // Con backend, cada anuncio importado pasa por el servidor (y por moderación).
      let enviados = 0;
      for (const a of validos) {
        try {
          const r = await fetch(API_URL + "/anuncios", {
            method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(a),
          });
          if (r.ok) {
            const creado = await r.json();
            tokens[creado.id] = creado.editToken;
            misPendientes.unshift({ ...a, id: creado.id, moderacion: "pendiente", estado: "activo" });
            enviados++;
          }
        } catch { /* se ignora ese anuncio */ }
      }
      guardarTokens();
      guardarPendientes();
      alert(`Importados ${enviados} anuncios válidos de ${lista.length}. Quedan pendientes de revisión.`);
    } else {
      anuncios = [...validos, ...anuncios];
      guardarLocal(anuncios);
      alert(`Importados ${validos.length} anuncios válidos de ${lista.length}.`);
    }
    pintar();
  } catch { alert("Ese archivo no es un JSON válido de anuncios."); }
});

// Anuncio compartido por enlace (#anuncio=...). Sin backend, se añade al tablón
// local; con backend el anuncio ya está (o estará) en el tablón compartido.
if (!API_URL && location.hash.startsWith("#anuncio=")) {
  try {
    const a = JSON.parse(decodeURIComponent(escape(atob(location.hash.slice(9).replaceAll("-", "+").replaceAll("_", "/")))));
    if (validarAnuncio(a).length === 0 && !anuncios.some((x) => x.id === a.id)) {
      anuncios.unshift(a);
      guardarLocal(anuncios);
    }
  } catch { /* enlace no válido: se ignora */ }
}

rellenarTablas();
actualizarAuto();
anuncios = await cargarAnuncios();
misPendientes = cargarPendientes();
if (API_URL) {
  const el = document.getElementById("moderacion-link");
  if (el) el.innerHTML = ` · <a href="${API_URL}/moderacion" target="_blank" rel="noopener">Moderación</a>`;
}
pintar();
