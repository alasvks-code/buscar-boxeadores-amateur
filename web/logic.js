// Lógica pura de "Buscar Boxeadores Amateur" — sin DOM, testeable en Node.
// Las clasificaciones son OPCIONES CERRADAS: el usuario nunca escribe
// libremente el sexo, la categoría de peso, la experiencia ni la provincia.

export const SEXOS = ["Femenino", "Masculino"];

export const MEDIOS_CONTACTO = ["WhatsApp", "Teléfono", "Correo", "Instagram"];

// Tabla de pesos amateur (13 categorías, élite IBA).
// Cada categoría se define por su límite superior en kg.
// "Peso mínimo" = hasta 48 kg; "Peso superpesado" = más de 92 kg.
export const TABLA_PESOS = [
  { id: "minimo", nombre: "Peso mínimo", maxKg: 48, rango: "Hasta 48 kg" },
  { id: "mosca", nombre: "Peso mosca", maxKg: 51, rango: "Más de 48 a 51 kg" },
  { id: "gallo", nombre: "Peso gallo", maxKg: 54, rango: "Más de 51 a 54 kg" },
  { id: "pluma", nombre: "Peso pluma", maxKg: 57, rango: "Más de 54 a 57 kg" },
  { id: "ligero", nombre: "Peso ligero", maxKg: 60, rango: "Más de 57 a 60 kg" },
  { id: "superligero", nombre: "Peso superligero", maxKg: 63.5, rango: "Más de 60 a 63,5 kg" },
  { id: "welter", nombre: "Peso wélter", maxKg: 67, rango: "Más de 63,5 a 67 kg" },
  { id: "superwelter", nombre: "Peso superwélter", maxKg: 71, rango: "Más de 67 a 71 kg" },
  { id: "medio", nombre: "Peso medio", maxKg: 75, rango: "Más de 71 a 75 kg" },
  { id: "semipesado", nombre: "Peso semipesado", maxKg: 80, rango: "Más de 75 a 80 kg" },
  { id: "crucero", nombre: "Peso crucero", maxKg: 86, rango: "Más de 80 a 86 kg" },
  { id: "pesado", nombre: "Peso pesado", maxKg: 92, rango: "Más de 86 a 92 kg" },
  { id: "superpesado", nombre: "Peso superpesado", maxKg: Infinity, rango: "Más de 92 kg" },
];

export function categoriaPorPeso(pesoKg) {
  const peso = Number(pesoKg);
  if (!Number.isFinite(peso) || peso <= 0) return null;
  return TABLA_PESOS.find((c) => peso <= c.maxKg) || TABLA_PESOS[TABLA_PESOS.length - 1];
}

// Tabla de experiencia por número de combates (opciones cerradas).
export const TABLA_EXPERIENCIA = [
  { id: "debutante", nombre: "Debutante", min: 0, max: 0, etiqueta: "Debutante (0 combates)" },
  { id: "1-3", nombre: "1 a 3 peleas", min: 1, max: 3, etiqueta: "1 a 3 peleas" },
  { id: "4-8", nombre: "4 a 8 peleas", min: 4, max: 8, etiqueta: "4 a 8 peleas" },
  { id: "9-15", nombre: "9 a 15 peleas", min: 9, max: 15, etiqueta: "9 a 15 peleas" },
  { id: "16-25", nombre: "16 a 25 peleas", min: 16, max: 25, etiqueta: "16 a 25 peleas" },
  { id: "mas-25", nombre: "Más de 25 peleas", min: 26, max: Infinity, etiqueta: "Más de 25 peleas" },
];

export function experienciaPorCombates(n) {
  const num = Number(n);
  if (!Number.isInteger(num) || num < 0) return null;
  return TABLA_EXPERIENCIA.find((e) => num >= e.min && num <= e.max) || null;
}

export const PROVINCIAS = [
  "A Coruña", "Álava", "Albacete", "Alicante", "Almería", "Asturias", "Ávila",
  "Badajoz", "Barcelona", "Bizkaia", "Burgos", "Cáceres", "Cádiz", "Cantabria",
  "Castellón", "Ciudad Real", "Córdoba", "Cuenca", "Gipuzkoa", "Girona",
  "Granada", "Guadalajara", "Huelva", "Huesca", "Illes Balears", "Jaén",
  "La Rioja", "Las Palmas", "León", "Lleida", "Lugo", "Madrid", "Málaga",
  "Murcia", "Navarra", "Ourense", "Palencia", "Pontevedra", "Salamanca",
  "Santa Cruz de Tenerife", "Segovia", "Sevilla", "Soria", "Tarragona",
  "Teruel", "Toledo", "Valencia", "Valladolid", "Zamora", "Zaragoza",
  "Ceuta", "Melilla",
];

function esTelefonoValido(v) {
  return /^[+\d][\d\s().-]{7,19}$/.test(String(v || "").trim());
}
function esCorreoValido(v) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(v || "").trim());
}
function esInstagramValido(v) {
  return /^@?[A-Za-z0-9._]{1,30}$/.test(String(v || "").trim());
}

export function validarContacto(medio, dato) {
  if (!MEDIOS_CONTACTO.includes(medio)) return "Elige un medio de contacto de la lista.";
  const d = String(dato || "").trim();
  if (!d) return "Escribe el dato de contacto para ese medio.";
  if ((medio === "WhatsApp" || medio === "Teléfono") && !esTelefonoValido(d)) return "Escribe un teléfono válido, por ejemplo +34 600 123 456.";
  if (medio === "Correo" && !esCorreoValido(d)) return "Escribe un correo válido, por ejemplo nombre@ejemplo.es.";
  if (medio === "Instagram" && !esInstagramValido(d)) return "Escribe un usuario de Instagram válido, por ejemplo @tu_usuario.";
  return null;
}

export function enlaceContacto(medio, dato) {
  const d = String(dato || "").trim();
  if (medio === "WhatsApp") return "https://wa.me/" + d.replace(/[+\s().-]/g, "").replace(/^00/, "");
  if (medio === "Teléfono") return "tel:" + d.replace(/[\s().-]/g, "");
  if (medio === "Correo") return "mailto:" + d;
  if (medio === "Instagram") return "https://www.instagram.com/" + d.replace(/^@/, "");
  return "#";
}

// Valida un anuncio. Devuelve un array de errores (vacío = válido).
// Solo acepta valores de las listas cerradas; cualquier otro valor es error.
export function validarAnuncio(a) {
  const errores = [];
  if (!a || typeof a !== "object") return ["Anuncio vacío."];
  if (!String(a.nombre || "").trim() || String(a.nombre).trim().length > 60) errores.push("El nombre es obligatorio (máx. 60 caracteres).");
  if (!SEXOS.includes(a.sexo)) errores.push("Elige el sexo: Femenino o Masculino.");
  const peso = Number(a.pesoKg);
  if (!Number.isFinite(peso) || peso < 35 || peso > 150) errores.push("El peso debe estar entre 35 y 150 kg.");
  const cat = categoriaPorPeso(peso);
  if (cat && a.categoriaId && a.categoriaId !== cat.id) errores.push("La categoría no coincide con el peso.");
  if (cat && !a.categoriaId) a.categoriaId = cat.id;
  const combates = Number(a.combates);
  if (!Number.isInteger(combates) || combates < 0 || combates > 300) errores.push("El número de combates debe ser un número entre 0 y 300.");
  const exp = experienciaPorCombates(combates);
  if (exp && a.experienciaId && a.experienciaId !== exp.id) errores.push("La experiencia no coincide con el número de combates.");
  if (exp && !a.experienciaId) a.experienciaId = exp.id;
  const v = Number(a.victorias || 0), d = Number(a.derrotas || 0), e = Number(a.empates || 0);
  if (![v, d, e].every((x) => Number.isInteger(x) && x >= 0)) errores.push("Victorias, derrotas y empates deben ser números enteros de 0 o más.");
  else if (v + d + e > combates) errores.push("Victorias + derrotas + empates no pueden superar el número de combates.");
  if (!PROVINCIAS.includes(a.provincia)) errores.push("Elige una provincia de la lista.");
  if (!String(a.ciudad || "").trim()) errores.push("La ciudad es obligatoria.");
  if (a.fechaVelada && Number.isNaN(Date.parse(a.fechaVelada))) errores.push("La fecha de la velada no es válida.");
  const errContacto = validarContacto(a.medioContacto, a.datoContacto);
  if (errContacto) errores.push(errContacto);
  return errores;
}

export function filtrarAnuncios(anuncios, f) {
  const texto = String(f?.texto || "").trim().toLowerCase();
  return (anuncios || []).filter((a) => {
    if (f?.soloActivos && a.estado !== "activo") return false;
    if (f?.sexo && a.sexo !== f.sexo) return false;
    if (f?.categoriaId && a.categoriaId !== f.categoriaId) return false;
    if (f?.provincia && a.provincia !== f.provincia) return false;
    if (f?.experienciaId && a.experienciaId !== f.experienciaId) return false;
    if (texto) {
      const hay = [a.nombre, a.ciudad, a.gimnasio, a.lugarVelada].join(" ").toLowerCase();
      if (!hay.includes(texto)) return false;
    }
    return true;
  });
}
