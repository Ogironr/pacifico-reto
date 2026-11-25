// Curación de la fuente (determinística, sin IA).
// Candado 1: ¿el documento es realmente la póliza? El material comercial se rechaza
// con la razón citada literalmente, y se señalan tensiones para que las revise Legal.

export type TipoDocumento = "paquete_contractual" | "condicionado" | "comercial" | "no_identificado";

export interface Senal {
  nombre: string;
  /** fragmento literal del documento que prueba la señal */
  cita: string;
}

export interface Clasificacion {
  tipo: TipoDocumento;
  etiqueta: string;
  bloquea: boolean;
  razon: string;
  senalesContractuales: Senal[];
  senalesComerciales: Senal[];
  palabras: number;
}

export interface Tension {
  tema: string;
  cubre: string;
  excluye: string;
}

const ETIQUETAS: Record<TipoDocumento, string> = {
  paquete_contractual: "Paquete contractual completo",
  condicionado: "Condicionado (condiciones generales y particulares)",
  comercial: "Material comercial, no la póliza",
  no_identificado: "No se reconoce como póliza",
};

function fold(s: string): string {
  return s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
}

/** Devuelve el fragmento literal (≈ una oración) alrededor de la primera coincidencia. */
function citaDe(text: string, re: RegExp): string | null {
  const m = re.exec(text);
  if (!m) return null;
  const start = Math.max(0, text.lastIndexOf("\n", m.index) + 1, m.index - 120);
  let end = text.indexOf("\n", m.index + m[0].length);
  if (end < 0 || end - m.index > 220) end = Math.min(text.length, m.index + m[0].length + 140);
  return text.slice(start, end).replace(/\s+/g, " ").trim();
}

function contar(text: string, re: RegExp): number {
  return (text.match(new RegExp(re.source, re.flags.includes("g") ? re.flags : re.flags + "g")) ?? []).length;
}

// Señales contractuales: estructura propia de un contrato de seguro.
const CONTRACTUALES: { nombre: string; re: RegExp; minimo: number }[] = [
  { nombre: "Condiciones generales", re: /condiciones generales/i, minimo: 1 },
  { nombre: "Condiciones particulares", re: /condiciones particulares/i, minimo: 1 },
  { nombre: "Certificado de seguro", re: /certificado/i, minimo: 3 },
  { nombre: "Solicitud del seguro", re: /solicitud/i, minimo: 3 },
  { nombre: "Exclusiones", re: /exclusiones/i, minimo: 1 },
  { nombre: "Procedimiento de siniestro", re: /siniestro/i, minimo: 5 },
  { nombre: "Defensoría del Asegurado", re: /defensor[ií]a del asegurado/i, minimo: 1 },
];

// Señales comerciales: el documento se remite a la póliza o habla en tono de venta.
const COMERCIALES: { nombre: string; re: RegExp; decisiva?: boolean }[] = [
  { nombre: "Se remite a la póliza", re: /priman? los t[eé]rminos y condiciones/i, decisiva: true },
  { nombre: "«Aplican restricciones»", re: /aplican restricciones/i },
  { nombre: "Lenguaje de beneficios", re: /principales beneficios/i },
  { nombre: "«Ventajas adicionales»", re: /ventajas adicionales/i },
];

export function clasificarDocumento(text: string): Clasificacion {
  const palabras = (text.match(/\S+/g) ?? []).length;

  const senalesContractuales: Senal[] = [];
  for (const s of CONTRACTUALES) {
    if (contar(text, s.re) >= s.minimo) senalesContractuales.push({ nombre: s.nombre, cita: citaDe(text, s.re) ?? "" });
  }
  const senalesComerciales: Senal[] = [];
  let decisiva: Senal | null = null;
  for (const s of COMERCIALES) {
    const cita = citaDe(text, s.re);
    if (cita) {
      const senal = { nombre: s.nombre, cita };
      senalesComerciales.push(senal);
      if (s.decisiva) decisiva = senal;
    }
  }

  const tiene = (n: string) => senalesContractuales.some((s) => s.nombre === n);
  const fuerzaContractual = senalesContractuales.length;
  let tipo: TipoDocumento;
  let razon: string;

  if (decisiva && fuerzaContractual < 4) {
    tipo = "comercial";
    razon = `El documento se remite a otro: «${decisiva.cita}». Hay que cargar la póliza a la que remite.`;
  } else if (senalesComerciales.length >= 2 && fuerzaContractual <= 2) {
    tipo = "comercial";
    razon = `Tiene lenguaje comercial y casi ninguna estructura de contrato (${fuerzaContractual} de ${CONTRACTUALES.length} señales).`;
  } else if (tiene("Condiciones generales") && tiene("Condiciones particulares") && (/se[ñn]or\(?a\)?/i.test(text.slice(0, 1500)) || /\bresumen\b/i.test(text))) {
    // Paquete completo: además del condicionado trae carta al asegurado o el resumen.
    tipo = "paquete_contractual";
    razon = `Trae la estructura completa del contrato (${fuerzaContractual} de ${CONTRACTUALES.length} señales).`;
  } else if (tiene("Condiciones generales") || tiene("Condiciones particulares") || fuerzaContractual >= 4) {
    tipo = "condicionado";
    razon = `Es un condicionado del seguro (${fuerzaContractual} de ${CONTRACTUALES.length} señales). Confirmar que sea la versión vigente.`;
  } else {
    tipo = "no_identificado";
    razon = `No se encontró la estructura de una póliza (${fuerzaContractual} de ${CONTRACTUALES.length} señales). Cargar las condiciones generales y particulares.`;
  }

  return {
    tipo,
    etiqueta: ETIQUETAS[tipo],
    bloquea: tipo === "comercial" || tipo === "no_identificado",
    razon,
    senalesContractuales,
    senalesComerciales,
    palabras,
  };
}

// ---------- Tensiones: algo se ofrece como cubierto y a la vez se excluye "de cualquier tipo" ----------

const STOP = new Set(["cualquier", "tarjetas", "tarjeta", "seguro", "asegurado", "cobertura", "credito", "debito", "como", "sobre", "entre", "desde", "hasta", "contra", "parte", "otros", "otras"]);
const COBERTURA = /(cobertura|cubre|cubrir|protecci[oó]n|protege|incluyendo|incluye|beneficio)/i;

// Una exclusión condicionada ("sin autorización previa, salvo…") no contradice una cobertura.
const CONDICIONAL = /\b(salvo|excepto|siempre que|sin la|sin el|sin previa|sin autorizaci[oó]n)\b/i;

function oraciones(text: string): string[] {
  // Los PDF cortan líneas a mitad de oración: se unen antes de separar oraciones.
  return text
    .replace(/\s*\n\s*/g, " ")
    .split(/(?<=[.;])\s+|\(\*\)/)
    .map((s) => s.replace(/\s+/g, " ").trim())
    .filter((s) => s.length > 20);
}

export function detectarTensiones(text: string, max = 3): Tension[] {
  const ors = oraciones(text);
  const out: Tension[] = [];
  const vistos = new Set<string>();
  for (const excl of ors) {
    const m = /\bde (cualquier (tipo|clase|naturaleza)|todo tipo)\b/i.exec(excl);
    if (!m || CONDICIONAL.test(excl)) continue;
    const antes = fold(excl.slice(0, m.index));
    const temas = (antes.match(/[a-zñ]{5,}/g) ?? []).filter((w) => !STOP.has(w));
    for (const tema of temas.slice(-3)) {
      if (vistos.has(tema)) continue;
      const cubre = ors.find((o) => o !== excl && fold(o).includes(tema) && COBERTURA.test(o) && !/no cubre|exclu/i.test(o));
      if (cubre) {
        vistos.add(tema);
        out.push({ tema, cubre, excluye: excl });
        if (out.length >= max) return out;
      }
    }
  }
  return out;
}
