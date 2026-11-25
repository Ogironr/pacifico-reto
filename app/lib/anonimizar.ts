// Candado 2: anonimización antes de cualquier llamada al modelo (Ley 29733).
// Determinística, sin IA. Solo reemplaza datos de la PERSONA asegurada:
// los teléfonos, correos, RUC y direcciones de la aseguradora y de las entidades
// (Defensoría, SBS, INDECOPI) se conservan porque el cliente los necesita.
// No guarda los valores originales: solo informa qué tipo de dato reemplazó y cuántas veces.

export type TipoDato = "nombre" | "dni" | "correo" | "poliza" | "imei" | "telefono" | "direccion" | "otro";

export const MARCADORES: Record<TipoDato, string> = {
  otro: "[DATO PERSONAL]",
  nombre: "[NOMBRE DEL ASEGURADO]",
  dni: "[DOCUMENTO DE IDENTIDAD]",
  correo: "[CORREO PERSONAL]",
  poliza: "[N.° DE PÓLIZA]",
  imei: "[IMEI]",
  telefono: "[TELÉFONO PERSONAL]",
  direccion: "[DIRECCIÓN PERSONAL]",
};

export interface Anonimizacion {
  texto: string;
  /** cantidad de reemplazos por tipo de dato (sin los valores originales) */
  reemplazos: Partial<Record<TipoDato, number>>;
  total: number;
}

const CORREO_PERSONAL = /\b[A-Za-z0-9._%+-]+@(gmail|hotmail|outlook|yahoo|live|icloud|msn|aol|proton(mail)?)\.[a-z.]{2,6}\b/gi;
const PALABRA_NOMBRE = "[A-ZÁÉÍÓÚÑ][A-Za-zÁÉÍÓÚÑáéíóúñü'’.-]+";
const PARECE_NOMBRE = new RegExp(`^${PALABRA_NOMBRE}(?:\\s+${PALABRA_NOMBRE}){1,5}$`);
const NO_ES_NOMBRE = /\b(es|la|el|los|las|de la persona|persona|será|para|que|con|del)\b/i;

function escaparRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Detecta valores personales en campos rotulados. Devuelve [tipo, valor literal]. */
function detectar(text: string): [TipoDato, string][] {
  const hallados: [TipoDato, string][] = [];
  const add = (t: TipoDato, v: string | undefined) => {
    const val = v?.trim().replace(/[.,;]+$/, "");
    // ignora valores que ya son marcadores (la anonimización es idempotente)
    if (val && val.length >= 3 && !val.startsWith("[")) hallados.push([t, val]);
  };

  // Nombre: línea siguiente al saludo de la carta ("Señor(a).-", "Estimado(a)")
  for (const m of text.matchAll(/(?:Se[ñn]or(?:\(a\)|a)?|Estimad[oa](?:\(a\))?)\s*[.:,-]*\s*\n\s*([^\n]{3,80})/g)) {
    const linea = m[1].trim();
    if (PARECE_NOMBRE.test(linea) && !NO_ES_NOMBRE.test(linea)) add("nombre", linea);
  }
  // Nombre: campos rotulados
  for (const m of text.matchAll(/(?:Nombres?\s+y\s+Apellidos|Nombre\s+del\s+(?:asegurado|contratante|titular)|Asegurado\s+titular)\s*:\s*([^\n]{3,80})/gi)) {
    const v = m[1].trim();
    if (PARECE_NOMBRE.test(v) && !NO_ES_NOMBRE.test(v)) add("nombre", v);
  }
  // Documento de identidad: DNI (8 dígitos), carné de extranjería, pasaporte
  for (const m of text.matchAll(/\b(?:DNI|D\.N\.I\.|Documento\s+de\s+identidad\s*:?\s*DNI)\s*(?:N[°º.]?\s*)?[–—:\-]?\s*(\d{8})\b/gi)) add("dni", m[1]);
  for (const m of text.matchAll(/\b(?:Carn[eé]\s+de\s+extranjer[ií]a|Pasaporte)\s*(?:N[°º.]?\s*)?[:–\-]?\s*([A-Z0-9]{6,12})\b/gi)) add("dni", m[1]);
  // N.° de póliza o certificado del asegurado
  for (const m of text.matchAll(/\b(?:P[oó]liza|Certificado)\s+N[°º.]?\s*:?\s*([0-9][0-9A-Z-]{5,})\b/gi)) add("poliza", m[1]);
  // IMEI (15 dígitos) y número de serie del equipo
  for (const m of text.matchAll(/\bIMEI\s*:?\s*(\d{14,16})\b/gi)) add("imei", m[1]);
  // Correo: campo rotulado (cualquier dominio) o dominio de correo personal
  for (const m of text.matchAll(/Correo\s+electr[oó]nico\s*:\s*([A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[a-z]{2,})/gi)) add("correo", m[1]);
  for (const m of text.matchAll(CORREO_PERSONAL)) add("correo", m[0]);
  // Teléfono y dirección: SOLO en campos que dicen explícitamente que son del asegurado.
  // "Teléfono:" o "Dirección:" a secas suelen ser de la Defensoría, SBS o INDECOPI y se conservan.
  for (const m of text.matchAll(/(?:Tel[eé]fono|Celular|M[oó]vil)\s+(?:del\s+(?:asegurado|contratante|titular)|personal)\s*:\s*(\+?[\d ()-]{7,15}\d)/gi)) add("telefono", m[1]);
  for (const m of text.matchAll(/(?:Direcci[oó]n|Domicilio)\s+del\s+(?:asegurado|contratante|titular)\s*:\s*([^\n]{5,80})/gi)) add("direccion", m[1]);

  return hallados;
}

export function anonimizar(text: string): Anonimizacion {
  const hallados = detectar(text);
  // Un mismo valor puede tener dos significados (p. ej. el DNI y el n.° de póliza iguales en un
  // espécimen): en ese caso se usa un marcador genérico para no rotularlo mal.
  const tipos = new Map<string, Set<TipoDato>>();
  for (const [t, v] of hallados) tipos.set(v, (tipos.get(v) ?? new Set()).add(t));
  // Valores más largos primero, para que un nombre completo se reemplace antes que una parte.
  const unicos = Array.from(tipos.entries()).sort((a, b) => b[0].length - a[0].length);

  let texto = text;
  const reemplazos: Partial<Record<TipoDato, number>> = {};
  for (const [valor, set] of unicos) {
    const tipo: TipoDato = set.size > 1 ? "otro" : [...set][0];
    const re = new RegExp(`(?<![\\w@.])${escaparRegex(valor)}(?![\\w@])`, set.has("correo") ? "gi" : "g");
    const n = (texto.match(re) ?? []).length;
    if (n === 0) continue;
    texto = texto.replace(re, MARCADORES[tipo]);
    reemplazos[tipo] = (reemplazos[tipo] ?? 0) + n;
  }
  const total = Object.values(reemplazos).reduce((a, b) => a + (b ?? 0), 0);
  return { texto, reemplazos, total };
}

export const ETIQUETA_DATO: Record<TipoDato, string> = {
  otro: "dato personal",
  nombre: "nombre",
  dni: "documento de identidad",
  correo: "correo personal",
  poliza: "n.° de póliza",
  imei: "IMEI",
  telefono: "teléfono personal",
  direccion: "dirección personal",
};
