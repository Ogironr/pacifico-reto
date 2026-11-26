// Validador determinístico (sin IA). Es la pieza que garantiza el rigor:
// el modelo propone, este código comprueba contra el texto fuente.

import { MARCA_ANEXO } from "./observaciones.ts";

export type CitaEstado = "verificada" | "aproximada" | "no_encontrada";

export interface ItemValidacion {
  cita: CitaEstado;
  /** 0..1: proporción de la cita encontrada en la fuente */
  similitud: number;
  /** cifras del texto claro que NO aparecen en la cita */
  cifrasSinRespaldo: string[];
  /** posición [inicio, fin) en la fuente original, si se ubicó */
  rango: [number, number] | null;
  /** si la cita venía en fragmentos ("…"), cuántos se verificaron literalmente y en orden */
  fragmentos?: number;
  /** cifras que no están en la cita pero sí en una línea del anexo de curación certificado */
  cifrasDelAnexo?: { cifra: string; linea: string }[];
}

const QUOTES = /[“”«»„‟"]/g;
const SQUOTES = /[‘’‚‛´`]/g;
const DASHES = /[‐‑‒–—―−]/g;

/** Normaliza un carácter; se usa para construir un mapa normalizado→original. */
function normChar(c: string): string {
  return c
    .replace(QUOTES, '"')
    .replace(SQUOTES, "'")
    .replace(DASHES, "-")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "");
}

/**
 * Normaliza texto y devuelve también, por cada carácter normalizado,
 * el índice del carácter original (para resaltar la cita en la fuente).
 */
const VINETA = /[•▪◦●■□➢►✓]/;
/** distancia máxima (caracteres normalizados) entre fragmentos de una cita compuesta */
const VENTANA_PASAJE = 1500;
const PAGINA = /^p[aá]gina\s+\d+\s+de\s+\d+/i;

export function normalizeWithMap(src: string): { text: string; map: number[] } {
  let out = "";
  const map: number[] = [];
  let lastWasSpace = true;
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    // Marcas de maquetación del PDF que no son contenido: viñetas y "Página N de M"
    // (el PDF las intercala en medio de una cláusula que sigue en la página siguiente).
    if (VINETA.test(ch)) continue;
    if ((ch === "P" || ch === "p") && lastWasSpace) {
      const m = PAGINA.exec(src.slice(i, i + 24));
      if (m) {
        i += m[0].length - 1;
        continue;
      }
    }
    // guion de corte de línea: "pala-\nbra" -> "palabra"
    if (ch === "-" && /\r?\n/.test(src.slice(i + 1, i + 3)) && /\w/.test(src[i - 1] ?? "")) {
      i += src[i + 1] === "\r" ? 2 : 1;
      continue;
    }
    if (/\s/.test(ch)) {
      if (!lastWasSpace) {
        out += " ";
        map.push(i);
        lastWasSpace = true;
      }
      continue;
    }
    const n = normChar(ch);
    for (const c of n) {
      out += c;
      map.push(i);
    }
    lastWasSpace = false;
  }
  if (out.endsWith(" ")) {
    out = out.slice(0, -1);
    map.pop();
  }
  return { text: out, map };
}

export function normalize(s: string): string {
  return normalizeWithMap(s).text;
}

/** Puntuación final/inicial que el modelo suele agregar o quitar. */
function trimEdges(s: string): string {
  return s.replace(/^[\s"'.,;:()\-…]+|[\s"'.,;:()\-…]+$/g, "");
}

/** Cifras relevantes: montos, porcentajes, plazos, teléfonos. Se comparan solo dígitos. */
export function extractNumbers(s: string): string[] {
  // separador de miles solo si le siguen exactamente 3 dígitos ("1,500", "100.000");
  // así "30, 48" o "10 y 15" se leen como cifras distintas.
  const found = s.match(/\d{1,3}(?:[.,]\d{3})+(?:[.,]\d{1,2})?(?!\d)|\d+(?:[.,]\d{1,2})?(?!\d)/g) ?? [];
  const nums = found
    .map((n) => n.trim().replace(/[.,]0{1,2}$/, "").replace(/[\s.,]/g, ""))
    .filter((n) => n.length > 0);
  return Array.from(new Set(nums));
}

/** Números escritos en palabras que suelen aparecer en pólizas ("treinta (30) días"). */
const WORD_NUMS: Record<string, string> = {
  uno: "1", una: "1", dos: "2", tres: "3", cuatro: "4", cinco: "5", seis: "6", siete: "7",
  ocho: "8", nueve: "9", diez: "10", once: "11", doce: "12", quince: "15", veinte: "20",
  treinta: "30", sesenta: "60", noventa: "90", cien: "100", ciento: "100",
};

/** Cifras de la cita: dígitos + números en palabras (la póliza dice "treinta (30) días"). */
function numbersInCita(s: string): Set<string> {
  const set = new Set(extractNumbers(s));
  for (const w of normalize(s).split(/[^a-z]+/)) {
    if (WORD_NUMS[w]) set.add(WORD_NUMS[w]);
  }
  return set;
}

function ngrams(words: string[], n: number): string[] {
  const out: string[] = [];
  for (let i = 0; i + n <= words.length; i++) out.push(words.slice(i, i + n).join(" "));
  return out;
}

export interface FuenteIndexada {
  original: string;
  norm: string;
  map: number[];
  grams: Set<string>;
  /** líneas numeradas del anexo de curación (sin el número de orden), si la fuente lo trae */
  anexo: string[];
}

/** Líneas del anexo de curación certificado por Legal: "3. Dato del socio: …" → "Dato del socio: …". */
function lineasAnexo(source: string): string[] {
  const i = source.indexOf(MARCA_ANEXO);
  if (i < 0) return [];
  return source
    .slice(i)
    .split(/\r?\n/)
    .map((l) => /^\s*\d+\.\s+(.*)$/.exec(l)?.[1]?.trim() ?? "")
    .filter((l) => l.length > 0);
}

export function indexSource(source: string): FuenteIndexada {
  const { text, map } = normalizeWithMap(source);
  const grams = new Set(ngrams(text.split(" "), 4));
  return { original: source, norm: text, map, grams, anexo: lineasAnexo(source) };
}

/**
 * Ubica una cita aproximada: cada 4-grama de la cita "vota" por dónde empezaría la cita
 * en la fuente (su posición menos su desplazamiento dentro de la cita) y gana la zona con
 * más votos. Así unas pocas palabras repetidas en el índice o en un título no le ganan al
 * pasaje real, que concentra la mayoría de los 4-gramas.
 */
function ubicarAproximada(norm: string, words: string[], grams: string[]): [number, number] | null {
  const largo = words.join(" ").length;
  const votos = new Map<number, number[]>();
  let desplaz = 0;
  for (let k = 0; k < grams.length; k++) {
    let pos = norm.indexOf(grams[k]);
    for (let n = 0; pos >= 0 && n < 40; n++) {
      const inicio = Math.max(0, pos - desplaz);
      const zona = Math.round(inicio / 60);
      const lista = votos.get(zona) ?? [];
      lista.push(inicio);
      votos.set(zona, lista);
      pos = norm.indexOf(grams[k], pos + 1);
    }
    desplaz += words[k].length + 1;
  }
  // La zona ganadora es la que, sumando sus vecinas (el inicio puede caer en el borde), junta más votos.
  let mejorZona: number | null = null;
  let mejorTotal = 0;
  for (const [zona, lista] of votos) {
    const total = lista.length + (votos.get(zona - 1)?.length ?? 0) + (votos.get(zona + 1)?.length ?? 0);
    if (total > mejorTotal) {
      mejorTotal = total;
      mejorZona = zona;
    }
  }
  if (mejorZona === null) return null;
  const inicios = [...(votos.get(mejorZona - 1) ?? []), ...(votos.get(mejorZona) ?? []), ...(votos.get(mejorZona + 1) ?? [])].sort((a, b) => a - b);
  const inicio = inicios[Math.floor(inicios.length / 2)];
  return [inicio, Math.min(norm.length - 1, inicio + largo - 1)];
}

export function validateItem(
  fuente: FuenteIndexada,
  textoClaro: string,
  citaLiteral: string,
): ItemValidacion {
  const cita = trimEdges(normalize(citaLiteral));
  let estado: CitaEstado = "no_encontrada";
  let similitud = 0;
  let rango: [number, number] | null = null;

  // Una cita muy corta ("LA COMPAÑÍA") existe en cualquier póliza y no respalda nada.
  // Excepción: valores de tabla con cifras ("SUMA ASEGURADA S/ 3000") de 4+ palabras.
  const palabras = cita.split(" ").length;
  const suficiente = palabras >= 4 && (cita.length >= 25 || /\d/.test(cita));
  // Cita en fragmentos unidos con "..." / "…" / "[...]": vale solo si CADA fragmento
  // existe literalmente y en el mismo orden que en la póliza.
  const frags = citaLiteral
    .split(/\s*(?:\[\s*(?:\.\.\.|…)\s*\]|\.\.\.|…)\s*/)
    .map((f) => trimEdges(normalize(f)))
    .filter((f) => f.length > 0);
  let fragmentos: number | undefined;
  if (suficiente && frags.length > 1 && frags.every((f) => f.split(" ").length >= 3)) {
    let desde = 0;
    let inicio = -1;
    let fin = -1;
    let todos = true;
    for (const f of frags) {
      const p = fuente.norm.indexOf(f, desde);
      if (p < 0) {
        todos = false;
        break;
      }
      if (inicio < 0) inicio = p;
      fin = p + f.length;
      desde = fin;
    }
    if (todos) {
      estado = "verificada";
      similitud = 1;
      fragmentos = frags.length;
      rango = [fuente.map[inicio], fuente.map[fin - 1] + 1];
    }
  }
  // Cita compuesta sin "…": oraciones o ítems de lista que existen literalmente, en el mismo
  // orden y dentro del mismo pasaje (ventana acotada), p. ej. dos exclusiones de una misma lista.
  // No vale combinar texto de secciones lejanas: eso podría tergiversar la póliza.
  if (suficiente && !fragmentos && fuente.norm.indexOf(cita) < 0) {
    const piezas = citaLiteral
      .split(/(?<=[.;:])\s+|\n+/)
      .map((p) => trimEdges(normalize(p)))
      .filter((p) => p.length > 0);
    if (piezas.length > 1) {
      let desde = 0;
      let inicio = -1;
      let fin = -1;
      let ok = true;
      for (const p of piezas) {
        const pos = fuente.norm.indexOf(p, desde);
        const lejos = fin >= 0 && pos - fin > VENTANA_PASAJE;
        if (pos < 0 || lejos || (p.split(" ").length < 3 && fin >= 0 && pos - fin > 200)) {
          ok = false;
          break;
        }
        if (inicio < 0) inicio = pos;
        fin = pos + p.length;
        desde = fin;
      }
      if (ok) {
        estado = "verificada";
        similitud = 1;
        fragmentos = piezas.length;
        rango = [fuente.map[inicio], fuente.map[fin - 1] + 1];
      }
    }
  }
  if (estado !== "verificada" && suficiente) {
    const idx = fuente.norm.indexOf(cita);
    if (idx >= 0) {
      estado = "verificada";
      similitud = 1;
      rango = [fuente.map[idx], fuente.map[idx + cita.length - 1] + 1];
    } else {
      const words = cita.split(" ");
      const g = ngrams(words, 4);
      if (g.length > 0) {
        const hits = g.filter((x) => fuente.grams.has(x)).length;
        similitud = hits / g.length;
        if (similitud >= 0.85) estado = "aproximada";
        if (similitud >= 0.5) {
          const zona = ubicarAproximada(fuente.norm, words, g);
          if (zona) rango = [fuente.map[zona[0]], fuente.map[zona[1]] + 1];
        }
      }
    }
  }

  // Toda cifra del texto claro debe estar respaldada por la cita.
  // En el texto claro solo se exigen cifras escritas con dígitos ("una cuenta" no es la cifra 1).
  const enCita = numbersInCita(citaLiteral);
  const faltan = extractNumbers(textoClaro).filter((n) => !enCita.has(n));
  // Una cifra que no está en la cita también cuenta como respaldada si está en una línea
  // del anexo de curación: ese anexo es parte de la fuente que firmó Legal (datos del socio).
  const cifrasDelAnexo: { cifra: string; linea: string }[] = [];
  const cifrasSinRespaldo = faltan.filter((n) => {
    const linea = (fuente.anexo ?? []).find((l) => numbersInCita(l).has(n));
    if (linea) cifrasDelAnexo.push({ cifra: n, linea });
    return !linea;
  });

  return {
    cita: estado,
    similitud,
    cifrasSinRespaldo,
    rango,
    ...(fragmentos ? { fragmentos } : {}),
    ...(cifrasDelAnexo.length ? { cifrasDelAnexo } : {}),
  };
}

/**
 * Anclaje: si la cita del modelo es casi literal (recortó, unió con "..." o
 * cambió una palabra), devuelve el fragmento EXACTO de la póliza que abarca
 * desde el primer hasta el último tramo coincidente. Devuelve null si no hay
 * un fragmento confiable. El resultado siempre es texto literal de la fuente.
 */
export function anchorToSource(fuente: FuenteIndexada, citaLiteral: string): string | null {
  const cita = trimEdges(normalize(citaLiteral.replace(/\s*(\.\.\.|…|\[\.\.\.\])\s*/g, " ")));
  const g = ngrams(cita.split(" "), 4);
  if (g.length < 2) return null;
  const hits = g.filter((x) => fuente.grams.has(x));
  if (hits.length / g.length < 0.6) return null;
  const start = fuente.norm.indexOf(hits[0]);
  if (start < 0) return null;
  // último 4-grama coincidente que aparezca después del inicio y cerca
  let end = -1;
  for (let k = hits.length - 1; k > 0; k--) {
    const p = fuente.norm.indexOf(hits[k], start);
    if (p >= 0 && p - start < cita.length * 1.8) {
      end = p + hits[k].length;
      break;
    }
  }
  if (end < 0) return null;
  const len = end - start;
  if (len < cita.length * 0.6 || len > cita.length * 1.8 + 40) return null;
  return fuente.original.slice(fuente.map[start], fuente.map[end - 1] + 1).replace(/\s+/g, " ").trim();
}

/** Encabezados de artículos/cláusulas de la fuente, para medir cobertura. */
export function findClauses(source: string): { ref: string; index: number }[] {
  // admite títulos en Markdown («### ARTÍCULO 5°») de la fuente curada
  const re = /^\s*(?:#+\s*)?((?:ART[IÍ]CULO|CL[AÁ]USULA|Art[ií]culo|Cl[aá]usula)\s+\d+[°º]?(?:\.\d+)*)/gm;
  const out: { ref: string; index: number }[] = [];
  let m: RegExpExecArray | null;
  while ((m = re.exec(source))) out.push({ ref: m[1].trim(), index: m.index });
  return out;
}

// ---------- Legibilidad (Szigriszt-Pazos / INFLESZ, para español) ----------

function syllables(word: string): number {
  const w = word.toLowerCase().replace(/[^a-záéíóúüñ]/g, "");
  if (!w) return 0;
  // grupos vocálicos, separando hiatos con vocal fuerte o tilde
  const groups = w.match(/[aeiouáéíóúü]+/g) ?? [];
  let count = 0;
  for (const g of groups) {
    let c = 1;
    for (let i = 1; i < g.length; i++) {
      const a = g[i - 1];
      const b = g[i];
      const strong = (x: string) => "aeoáéó".includes(x);
      const accentedWeak = (x: string) => "íú".includes(x);
      if ((strong(a) && strong(b)) || accentedWeak(a) || accentedWeak(b)) c++;
    }
    count += c;
  }
  return Math.max(1, count);
}

export interface Legibilidad {
  palabras: number;
  frases: number;
  inflesz: number;
  nivel: string;
}

export function readability(text: string): Legibilidad {
  const words = text.match(/[A-Za-zÁÉÍÓÚÜÑáéíóúüñ]+/g) ?? [];
  const sentences = Math.max(1, (text.match(/[.!?;:]+(\s|$)|\n\s*\n/g) ?? []).length);
  const syl = words.reduce((a, w) => a + syllables(w), 0);
  const n = Math.max(1, words.length);
  const score = 206.835 - 62.3 * (syl / n) - n / sentences;
  const s = Math.max(0, Math.min(100, score));
  const nivel =
    s < 40 ? "Muy difícil" : s < 55 ? "Algo difícil" : s < 65 ? "Normal" : s < 80 ? "Bastante fácil" : "Muy fácil";
  return { palabras: words.length, frases: sentences, inflesz: Math.round(s), nivel };
}
