// Paso 1 · Curación y análisis: observaciones que la IA no debe resolver sola (sin IA).
// Paso 2 · Certificación: Legal (o el socio, si es un dato suyo) resuelve cada una y la
// respuesta se agrega a la fuente como «Anexo de curación», dentro del texto que se firma.
// Así el modelo cita el anexo como cualquier cláusula y el validador lo comprueba.

import { detectarTensiones } from "./curate.ts";

export type Responsable = "Legal" | "Socio";

export interface Campo {
  clave: string;
  etiqueta: string;
  placeholder: string;
  /** solo números enteros (plazos) */
  numerico?: boolean;
}

export interface Observacion {
  id: string;
  responsable: Responsable;
  titulo: string;
  /** por qué importa, en una frase */
  detalle: string;
  /** fragmentos literales del documento */
  ejemplos: string[];
  conteo: number;
  pregunta: string;
  /** Legal elige un criterio… */
  opciones?: string[];
  /** …o el socio completa datos */
  campos?: Campo[];
  /** respuesta de ejemplo para scripts y demos (nunca se aplica sola) */
  demo: Resolucion;
}

export interface Resolucion {
  opcion?: string;
  valores?: Record<string, string>;
}

export type Resoluciones = Record<string, Resolucion>;

export const MARCA_ANEXO = "ANEXO DE CURACIÓN CERTIFICADO POR LEGAL";

/** Separa el anexo de curación (si ya se agregó) del texto de la póliza. */
export function separarAnexo(text: string): { base: string; anexo: string } {
  const i = text.indexOf(MARCA_ANEXO);
  if (i < 0) return { base: text, anexo: "" };
  // el anexo va como título Markdown («## ANEXO…»): los «#» no son parte de la póliza
  return { base: text.slice(0, i).replace(/#+\s*$/, "").trimEnd(), anexo: text.slice(i) };
}

function plano(text: string): string {
  // sin las marcas de título del Markdown («## INTRODUCCIÓN» → «INTRODUCCIÓN»)
  return text.replace(/^\s*#{1,6}\s+/gm, "").replace(/\s*\n\s*/g, " ").replace(/\s+/g, " ");
}

function ejemplosDe(texto: string, re: RegExp, max = 3, ancho = 70): string[] {
  const g = new RegExp(re.source, re.flags.includes("g") ? re.flags : re.flags + "g");
  const out: string[] = [];
  const vistos = new Set<string>();
  for (const m of texto.matchAll(g)) {
    const ini = Math.max(0, m.index! - ancho);
    const fin = Math.min(texto.length, m.index! + m[0].length + ancho);
    let frag = texto.slice(ini, fin);
    // recorta a límites de palabra
    if (ini > 0) frag = frag.replace(/^\S*\s/, "");
    if (fin < texto.length) frag = frag.replace(/\s\S*$/, "");
    const clave = frag.toLowerCase();
    if (vistos.has(clave)) continue;
    vistos.add(clave);
    out.push(frag.trim());
    if (out.length >= max) break;
  }
  return out;
}

function contar(texto: string, re: RegExp): number {
  return (texto.match(new RegExp(re.source, re.flags.includes("g") ? re.flags : re.flags + "g")) ?? []).length;
}

const Y_O = /\by\/o\b/i;
// Remisión = una frase que manda a leer otra parte («en los numerales A, B…», «conforme al artículo 5»),
// no el título del artículo.
const REMISION = /\b(?:en|del?|al|seg[uú]n|conforme a(?:l)?|establecid[oa]s? en(?: el)?|señalad[oa]s? en(?: el)?)\s+(?:el\s+|los\s+|las?\s+)?(?:numeral(?:es)?|art[ií]culos?|literal(?:es)?|incisos?)\s+(?:[\dA-Z]\b|\d+|precedentes?|anteriores?)/i;
// Para los ejemplos: «y/o» en minúsculas, dentro de una oración (no en títulos).
const Y_O_EJEMPLO = /[a-záéíóúñ]+ y\/o [a-záéíóúñ]+/;
const PLAZO_XX = /\b(?:hasta\s+)?X{2,}\s+(horas|d[ií]as|meses)\s+(\S+)/i;
const MONTO = /(S\/\.?|US\$|\$)\s?\d/i;
const SUMA_EN_PARTICULARES = /suma asegurada[^.]{0,80}(establecid|indicad|señalad|especificad)[^.]{0,40}condiciones particulares/i;
const ENTIDAD_SOCIO = /entidad del sistema financiero[^.]{0,40}indicada en las condiciones particulares/i;

const CRITERIO_Y_O = [
  "Inclusivo: uno, otro o ambos",
  "Caso a caso: el resumen mantiene «y/o» y Legal revisa cada ítem",
];
const CRITERIO_REMISION = [
  "El resumen repite lo que dice la cláusula a la que remite",
  "El resumen mantiene la remisión e indica dónde leerla",
];
const CRITERIO_TENSION = [
  "Prevalece la exclusión: se comunica como no cubierto",
  "Prevalece la cobertura: la exclusión se refiere a otro caso",
];

export function detectarObservaciones(textoCompleto: string): Observacion[] {
  const { base } = separarAnexo(textoCompleto);
  const t = plano(base);
  const obs: Observacion[] = [];

  // ---------- Legal: ambigüedades del texto ----------
  const nyo = contar(t, Y_O);
  if (nyo > 0) {
    obs.push({
      id: "y_o",
      responsable: "Legal",
      titulo: "«y/o»: ¿uno, otro o ambos?",
      detalle: "Si la IA lo resume con «y» o con «o», cambia la cobertura. Legal fija una sola lectura para todo el documento.",
      ejemplos: ejemplosDe(t, Y_O_EJEMPLO),
      conteo: nyo,
      pregunta: "¿Cómo debe leerse «y/o» en este documento?",
      opciones: CRITERIO_Y_O,
      demo: { opcion: CRITERIO_Y_O[0] },
    });
  }

  const nrem = contar(t, REMISION);
  if (nrem > 0) {
    obs.push({
      id: "remisiones",
      responsable: "Legal",
      titulo: "Remisiones a otros artículos",
      detalle: "El resumen no puede apoyarse en una cláusula que no cita.",
      ejemplos: ejemplosDe(t, REMISION),
      conteo: nrem,
      pregunta: "¿Qué hace el resumen cuando una cláusula remite a otra?",
      opciones: CRITERIO_REMISION,
      demo: { opcion: CRITERIO_REMISION[0] },
    });
  }

  for (const ten of detectarTensiones(base)) {
    obs.push({
      id: `tension-${ten.tema}`,
      responsable: "Legal",
      titulo: `Beneficio que choca con una exclusión: «${ten.tema}»`,
      detalle: "El documento ofrece algo que luego excluye «de cualquier tipo».",
      ejemplos: [ten.cubre, ten.excluye],
      conteo: 1,
      pregunta: "¿Qué prevalece para el cliente?",
      opciones: CRITERIO_TENSION,
      demo: { opcion: CRITERIO_TENSION[0] },
    });
  }

  // ---------- Socio: datos que no están en la póliza ----------
  const grupos = new Map<string, { unidad: string; sentido: "despues" | "antes"; n: number; ejemplo: string }>();
  for (const m of t.matchAll(new RegExp(PLAZO_XX.source, "gi"))) {
    const unidad = m[1].toLowerCase().replace("dias", "días");
    const resto = t.slice(m.index! + m[0].length - m[2].length, m.index! + m[0].length + 40);
    const sentido = /^previ[oa]s/i.test(m[2]) || /antes/i.test(m[2]) ? "antes" : "despues";
    const clave = `${unidad}-${sentido}`;
    const g = grupos.get(clave);
    if (g) g.n++;
    else grupos.set(clave, { unidad, sentido, n: 1, ejemplo: `${m[0]} ${resto.slice(m[2].length).trim()}`.replace(/\s\S*$/, "") });
  }
  for (const [clave, g] of grupos) {
    const cuando = g.sentido === "antes" ? "antes del bloqueo" : "después del evento";
    const demo = g.unidad === "horas" ? (g.sentido === "antes" ? "72" : "24") : g.unidad === "días" ? "30" : "1";
    obs.push({
      id: `plazo-${clave}`.normalize("NFD").replace(/[̀-ͯ]/g, ""),
      responsable: "Socio",
      titulo: `Plazo en blanco: «XX ${g.unidad}» ${cuando}`,
      detalle: "El número lo fija cada socio en las condiciones particulares. Sin él, el cliente no sabe cuánto tiempo está cubierto.",
      ejemplos: [g.ejemplo],
      conteo: g.n,
      pregunta: `¿Cuántas ${g.unidad} ${cuando} cubre el plan de este socio?`,
      campos: [{ clave: "cantidad", etiqueta: `Cantidad de ${g.unidad}`, placeholder: demo, numerico: true }],
      demo: { valores: { cantidad: demo } },
    });
  }

  if (SUMA_EN_PARTICULARES.test(t) && contar(t, MONTO) < 3) {
    obs.push({
      id: "montos",
      responsable: "Socio",
      titulo: "Montos del plan: suma asegurada y prima",
      detalle: "La póliza remite a las condiciones particulares y no trae las cifras.",
      ejemplos: ejemplosDe(t, SUMA_EN_PARTICULARES, 1, 30),
      conteo: 1,
      pregunta: "¿Cuáles son los montos del plan que vende este socio?",
      campos: [
        { clave: "suma", etiqueta: "Suma asegurada", placeholder: "S/ 3000 por vigencia" },
        { clave: "prima", etiqueta: "Prima", placeholder: "S/ 9.90 mensuales" },
      ],
      demo: { valores: { suma: "S/ 3000 por vigencia", prima: "S/ 9.90 mensuales" } },
    });
  }

  if (ENTIDAD_SOCIO.test(t)) {
    obs.push({
      id: "entidad",
      responsable: "Socio",
      titulo: "Quién es el socio y por dónde se avisa",
      detalle: "La póliza dice «la entidad indicada en las condiciones particulares»; el cliente necesita el nombre y el canal.",
      ejemplos: ejemplosDe(t, ENTIDAD_SOCIO, 1, 20),
      conteo: 1,
      pregunta: "¿Cuál es la entidad y por dónde se bloquea la tarjeta?",
      campos: [
        { clave: "nombre", etiqueta: "Nombre de la entidad", placeholder: "Banco Demo" },
        { clave: "canal", etiqueta: "Canal para bloquear y avisar", placeholder: "la app del banco o el (01) 000-0000" },
      ],
      demo: { valores: { nombre: "Banco Demo", canal: "la app del banco o el (01) 000-0000" } },
    });
  }

  return obs;
}

/** Devuelve las observaciones sin resolver (o mal resueltas). */
export function faltantes(obs: Observacion[], res: Resoluciones | undefined): Observacion[] {
  return obs.filter((o) => {
    const r = res?.[o.id];
    if (!r) return true;
    if (o.opciones) return !r.opcion || !o.opciones.includes(r.opcion);
    if (o.campos)
      return o.campos.some((c) => {
        const v = (r.valores?.[c.clave] ?? "").trim();
        return !v || v.length > 120 || (c.numerico && !/^\d{1,4}$/.test(v));
      });
    return false;
  });
}

function limpio(v: string): string {
  return v.replace(/\s+/g, " ").replace(/[«»]/g, "").trim().slice(0, 120);
}

/** Texto del anexo que se agrega a la fuente y se firma con ella. */
export function construirAnexo(obs: Observacion[], res: Resoluciones, revisor: string): string {
  const lineas: string[] = [];
  for (const o of obs) {
    const r = res[o.id];
    if (o.id === "y_o") {
      lineas.push(
        r.opcion === CRITERIO_Y_O[0]
          ? "Criterio de Legal: la expresión y/o se lee de forma inclusiva; aplica a uno, a otro o a ambos."
          : "Criterio de Legal: la expresión y/o se mantiene tal cual en el resumen y Legal la revisa en cada caso.",
      );
    } else if (o.id === "remisiones") {
      lineas.push(
        r.opcion === CRITERIO_REMISION[0]
          ? "Criterio de Legal: cuando una cláusula remite a otra, el resumen explica lo que dice la cláusula remitida."
          : "Criterio de Legal: cuando una cláusula remite a otra, el resumen mantiene la remisión e indica dónde leerla.",
      );
    } else if (o.id.startsWith("tension-")) {
      const tema = o.id.slice("tension-".length);
      lineas.push(`Criterio de Legal sobre ${tema}: ${r.opcion === CRITERIO_TENSION[0] ? "prevalece la exclusión y se comunica como no cubierto." : "prevalece la cobertura; la exclusión se refiere a otro caso."}`);
    } else if (o.id.startsWith("plazo-")) {
      const n = limpio(r.valores!.cantidad);
      lineas.push(`Dato del socio: donde la póliza dice ${o.titulo.replace(/^Plazo en blanco: /, "").replace(/[«»]/g, "")}, el plazo es de ${n} ${o.titulo.includes("días") ? "días" : o.titulo.includes("meses") ? "meses" : "horas"}.`);
    } else if (o.id === "montos") {
      lineas.push(`Dato del socio: la suma asegurada del plan es ${limpio(r.valores!.suma)}.`);
      lineas.push(`Dato del socio: la prima del plan es ${limpio(r.valores!.prima)}.`);
    } else if (o.id === "entidad") {
      lineas.push(`Dato del socio: la entidad del sistema financiero es ${limpio(r.valores!.nombre)}.`);
      lineas.push(`Dato del socio: para bloquear la tarjeta y avisar, el canal es ${limpio(r.valores!.canal)}.`);
    }
  }
  return `## ${MARCA_ANEXO}\n\nRevisado por ${limpio(revisor)}. Resuelve las observaciones de la curación; donde la póliza es ambigua o remite a las condiciones particulares, prevalece este anexo.\n\n${lineas.map((l, k) => `${k + 1}. ${l}`).join("\n")}`;
}

/** Resoluciones de ejemplo para scripts de prueba (nunca las usa la interfaz por sí sola). */
export function resolucionesDemo(obs: Observacion[]): Resoluciones {
  return Object.fromEntries(obs.map((o) => [o.id, o.demo]));
}
