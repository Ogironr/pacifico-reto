// Curación a Markdown (determinística, sin IA).
// Convierte el texto extraído del PDF en un documento limpio que Legal certifica y el modelo lee:
// - quita el índice (que repite los títulos y confunde la ubicación de las citas);
// - quita los «Página N de M» de la maquetación;
// - une las líneas que el PDF cortó a mitad de oración (y las palabras cortadas con guion);
// - marca capítulos, artículos y secciones como títulos, y las viñetas como listas.
// No cambia ninguna palabra del contrato: solo saltos de línea, marcas de maquetación y el índice.
// Es idempotente: aplicarlo dos veces da el mismo resultado.

const PAGINA_LINEA = /^\s*p[aá]gina\s+\d+\s+de\s+\d+\s*$/i;
const PAGINA_FIN = /\s+p[aá]gina\s+\d+\s+de\s+\d+\s*$/i;
const INDICE = /^\s*(í|i)ndice\s*$/i;
const CAPITULO = /^cap[ií]tulo\s+[ivxlc\d]+\b/i;
const ARTICULO = /^art[ií]culo\s+\d+/i;
/** "7. EXCLUSIONES", "3.1 COBERTURA" (numerado y en mayúsculas) */
const NUMERADO = /^\d+(\.\d+)*\.?\s+[A-ZÁÉÍÓÚÑ][A-ZÁÉÍÓÚÑ ,/()–-]{3,}$/;
const SECCION =
  /\b(condiciones generales|condiciones particulares|introducci[oó]n|resumen|solicitud|certificado|cl[aá]usulas?|anexo|exclusiones|coberturas?|definiciones)\b/i;
const VINETA = /^[•▪◦●■□➢►✓]\s*/;
const ITEM = /^(-\s|[a-z]\)\s|[a-z]\.\s|\d+[.)]\s|[ivx]+\)\s)/i;

function mayusculas(l: string): number {
  const letras = l.replace(/[^A-Za-zÁÉÍÓÚÑáéíóúñ]/g, "");
  if (letras.length === 0) return 0;
  return letras.replace(/[^A-ZÁÉÍÓÚÑ]/g, "").length / letras.length;
}

/** Nivel de título de una línea (2 = capítulo o sección, 3 = artículo), o 0 si no es título. */
function nivelTitulo(l: string): number {
  const t = l.trim();
  if (!t || t.length > 120) return 0;
  if (CAPITULO.test(t)) return 2;
  if (ARTICULO.test(t)) return 3;
  if (NUMERADO.test(t) && mayusculas(t) > 0.8) return 3;
  if (mayusculas(t) > 0.85 && t.length <= 90 && !/[.;:]$/.test(t) && !/^\[/.test(t) && SECCION.test(t)) return 2;
  return 0;
}

/** Quita el bloque de índice: la línea «ÍNDICE» y los títulos que la siguen, salvo el último (que es el real). */
function quitarIndice(lineas: string[]): string[] {
  const i = lineas.findIndex((l) => INDICE.test(l));
  if (i < 0) return lineas;
  let j = i + 1;
  let ultimoTitulo = -1;
  while (j < lineas.length) {
    const t = lineas[j].trim();
    if (!t) { j++; continue; }
    const esTitulo = nivelTitulo(t) > 0 || (mayusculas(t) > 0.8 && t.length <= 90);
    if (!esTitulo) break;
    ultimoTitulo = j;
    j++;
  }
  if (ultimoTitulo < 0) return lineas;
  // El índice termina en el último título antes del primer párrafo: ese título es el real.
  return [...lineas.slice(0, i), ...lineas.slice(ultimoTitulo)];
}

export function aMarkdown(texto: string): string {
  let lineas = texto.replace(/\r\n?/g, "\n").split("\n");
  lineas = lineas.filter((l) => !PAGINA_LINEA.test(l)).map((l) => l.replace(PAGINA_FIN, ""));
  lineas = quitarIndice(lineas);

  const out: string[] = [];
  let parrafo = "";
  let ultimaLen = 0; // largo de la última línea original agregada al párrafo
  const cerrar = () => {
    if (parrafo) out.push(parrafo);
    parrafo = "";
  };
  const empezar = (texto: string, linea: string) => {
    parrafo = texto;
    ultimaLen = linea.length;
  };
  for (const cruda of lineas) {
    const l = cruda.trim();
    if (!l) {
      cerrar();
      continue;
    }
    // Ya está en Markdown (idempotencia).
    if (/^#{1,6}\s/.test(l)) {
      cerrar();
      out.push(l);
      continue;
    }
    const nivel = nivelTitulo(l);
    if (nivel > 0) {
      cerrar();
      out.push(`${"#".repeat(nivel)} ${l}`);
      continue;
    }
    if (VINETA.test(l)) {
      cerrar();
      empezar(`- ${l.replace(VINETA, "")}`, l);
      continue;
    }
    if (ITEM.test(l) && parrafo) {
      cerrar();
      empezar(l, l);
      continue;
    }
    if (parrafo) {
      const prev = parrafo;
      // Palabra cortada con guion al final de la línea: «pala-» + «bra».
      if (/[A-Za-zÁÉÍÓÚÑáéíóúñ]-$/.test(prev) && /^[a-záéíóúñ]/.test(l)) {
        parrafo = prev.slice(0, -1) + l;
        ultimaLen = l.length;
        continue;
      }
      // La línea anterior se cortó a mitad de oración (larga y sin puntuación final): se une.
      // Las filas cortas de una tabla («MONEDA NUEVOS SOLES») no se unen.
      const cortada = /,$/.test(prev) || (!/[.:;!?]$/.test(prev) && (ultimaLen >= 60 || /^[a-záéíóúñ(,]/.test(l)));
      if (cortada) {
        parrafo = `${prev} ${l}`;
        ultimaLen = l.length;
        continue;
      }
      cerrar();
    }
    empezar(l, l);
  }
  cerrar();
  return out.join("\n\n") + "\n";
}
