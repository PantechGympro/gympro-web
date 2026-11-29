/**
 * utils/peso.js — Conversion kg <-> lb y utilidades de "peso por serie".
 *
 * Convencion compartida con `reps`: un campo de peso puede traer un solo
 * valor ("60") o una lista separada por comas ("60,65,70") para series con
 * cargas distintas (series descendentes, piramides, calentamiento). Estas
 * funciones son conscientes de esa convencion para que el conversor de
 * unidades y el reparto por serie funcionen igual en toda la app.
 */

// 1 lb = este numero de kg (mismo factor que usa gympro-mobile).
export const KG_POR_LB = 0.453592;

export const kgALb = (kg) => kg / KG_POR_LB;
export const lbAKg = (lb) => lb * KG_POR_LB;

const esLb = (unidad) => String(unidad || "kg").toLowerCase().startsWith("lb");

const redondear1 = (n) => Math.round(n * 10) / 10;

/** Convierte un unico numero de una unidad a otra. */
export function convertirPeso(valor, deUnidad, aUnidad) {
  const n = typeof valor === "number" ? valor : parseFloat(valor);
  if (Number.isNaN(n)) return valor;
  if (esLb(deUnidad) === esLb(aUnidad)) return n;
  return redondear1(esLb(deUnidad) ? lbAKg(n) : kgALb(n));
}

/**
 * Convierte un valor o una lista "60,65,70" completa de una unidad a otra.
 * Deja tal cual cualquier token no numerico (p. ej. "BW") para no romper
 * anotaciones libres, y conserva la cantidad de valores de la lista.
 */
export function convertirListaPeso(valor, deUnidad, aUnidad) {
  if (valor === null || valor === undefined || valor === "") return valor ?? "";
  if (esLb(deUnidad) === esLb(aUnidad)) return valor;
  return String(valor)
    .split(",")
    .map((tok) => {
      const t = tok.trim();
      if (t === "") return t;
      const n = parseFloat(t);
      if (Number.isNaN(n)) return t;
      return String(redondear1(esLb(deUnidad) ? lbAKg(n) : kgALb(n)));
    })
    .join(",");
}

/**
 * Equivalente en la otra unidad, solo para mostrar (no modifica el valor
 * guardado). Util para el "aprox 132.3 lb" junto al campo de peso.
 */
export function equivalenciaPeso(valor, unidad) {
  if (valor === null || valor === undefined || valor === "") return "";
  const otra = esLb(unidad) ? "kg" : "lb";
  return convertirListaPeso(valor, unidad, otra);
}

/**
 * Reparte un valor (unico o lista "60,65,70") en `n` series concretas.
 * - Lista con >= n valores: toma los primeros n.
 * - Lista con < n valores: repite el ultimo para completar.
 * - Valor unico o vacio: lo repite en las n series (comportamiento previo).
 */
export function repartirPorSerie(valor, n) {
  const total = Math.max(1, n || 1);
  const partes = String(valor ?? "").split(",").map((t) => t.trim()).filter((t) => t !== "");
  if (partes.length === 0) return Array.from({ length: total }, () => "");
  return Array.from({ length: total }, (_, i) => partes[Math.min(i, partes.length - 1)]);
}

/**
 * "Modo de carga" de un ejercicio: en algunos (mancuernas, máquinas,
 * discos por lado de una barra) el peso que se anota puede ser el TOTAL
 * que se levanta, o solo lo que se carga POR LADO de una barra —en cuyo
 * caso el total real es (peso_por_lado × 2) + peso de la barra. Un
 * "Press Banca" con 20 por lado y barra de 20kg son en realidad 60kg
 * totales, no 20 — de ahí la ambigüedad que esto resuelve.
 */
export const MODO_CARGA_TOTAL    = "total";
export const MODO_CARGA_POR_LADO = "por_lado";

// Barra olímpica estándar: 20kg (gimnasios en kg) o 45lb (convención usual
// en gimnasios que miden en libras; no es la conversión exacta de 20kg,
// es el estándar real de esas barras).
export const BARRA_DEFAULT_KG = 20;
export const BARRA_DEFAULT_LB = 45;

export function pesoBarraPorDefecto(unidad) {
  return esLb(unidad) ? BARRA_DEFAULT_LB : BARRA_DEFAULT_KG;
}

/**
 * Valor o lista ya resuelta a TOTAL real, según el modo de carga.
 * - "total" (o modo ausente/desconocido): el valor ya es el total, se
 *   devuelve tal cual.
 * - "por_lado": cada valor de la lista se multiplica por 2 y se le suma
 *   el peso de la barra (el indicado, o el de por defecto según unidad).
 * Token no numérico (p. ej. "BW") se deja tal cual, igual que en
 * convertirListaPeso/equivalenciaPeso.
 */
export function pesoTotalLista(valor, modoCarga, pesoBarra, unidad) {
  if (valor === null || valor === undefined || valor === "") return valor ?? "";
  if (modoCarga !== MODO_CARGA_POR_LADO) return valor;
  const barraNum = parseFloat(pesoBarra);
  const barra = Number.isNaN(barraNum) ? pesoBarraPorDefecto(unidad) : barraNum;
  return String(valor)
    .split(",")
    .map((tok) => {
      const t = tok.trim();
      if (t === "") return t;
      const n = parseFloat(t);
      if (Number.isNaN(n)) return t;
      return String(redondear1(n * 2 + barra));
    })
    .join(",");
}
