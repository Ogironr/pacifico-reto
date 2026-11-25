// Candado 3: "fuente validada por Legal". Solo servidor.
// La validación es un registro firmado con HMAC (secreto del servidor) que ata
// revisor + fecha + huella SHA-256 del texto curado. Si el texto cambia, la huella
// deja de coincidir y la generación se bloquea.
// Prototipo: el revisor es un campo libre; en producción, SSO corporativo con rol de Legal.
import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";

export interface ValidacionFuente {
  huella: string;
  revisor: string;
  fecha: string;
  /** candado 4: constancia firmada si Legal validó con secciones críticas ausentes */
  observacion: string;
  firma: string;
}

let secretoEfimero: string | null = null;
function secreto(): string {
  const s = process.env.VALIDATION_SECRET;
  if (s && s.length >= 16) return s;
  // Sin secreto configurado: uno aleatorio por proceso (sirve en local/Docker; en Vercel,
  // con varias instancias, hay que definir VALIDATION_SECRET).
  if (!secretoEfimero) {
    secretoEfimero = randomBytes(32).toString("hex");
    console.warn("VALIDATION_SECRET no definido: se usa un secreto temporal de este proceso.");
  }
  return secretoEfimero;
}

export function huellaDe(texto: string): string {
  return createHash("sha256").update(texto).digest("hex");
}

function calcularFirma(huella: string, revisor: string, fecha: string, observacion: string): string {
  return createHmac("sha256", secreto()).update(`${huella}|${revisor}|${fecha}|${observacion}`).digest("hex");
}

export function firmarValidacion(texto: string, revisor: string, observacion = ""): ValidacionFuente {
  const huella = huellaDe(texto);
  const fecha = new Date().toISOString();
  return { huella, revisor, fecha, observacion, firma: calcularFirma(huella, revisor, fecha, observacion) };
}

export type ResultadoVerificacion = { ok: true } | { ok: false; status: 428 | 409 | 403; error: string };

export function verificarValidacion(texto: string, v: Partial<ValidacionFuente> | undefined): ResultadoVerificacion {
  if (!v?.huella || !v.revisor || !v.fecha || !v.firma) {
    return { ok: false, status: 428, error: "Falta la validación de la fuente por Legal. Valida el documento curado antes de generar." };
  }
  if (v.huella !== huellaDe(texto)) {
    return { ok: false, status: 409, error: "El texto cambió después de que Legal lo validó. Vuelve a validar la fuente." };
  }
  const esperada = Buffer.from(calcularFirma(v.huella, v.revisor, v.fecha, v.observacion ?? ""), "hex");
  const recibida = Buffer.from(v.firma, "hex");
  if (esperada.length !== recibida.length || !timingSafeEqual(esperada, recibida)) {
    return { ok: false, status: 403, error: "La validación de la fuente no es auténtica." };
  }
  return { ok: true };
}
