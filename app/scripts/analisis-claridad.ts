// Señales de ambigüedad y baja legibilidad en una póliza (determinístico, sin IA).
import { readFileSync } from "node:fs";
import { readability } from "../lib/validate.ts";
const docs: [string, string][] = [["Celu", "celu"], ["Viajero", "viajero"], ["Tarjeta Plus", "tarjeta-plus"]];
for (const [n, id] of docs) {
  const t = readFileSync(`public/samples/${id}.txt`, "utf8");
  const plano = t.replace(/\s+/g, " ");
  const oraciones = plano.split(/(?<=[.;:])\s+(?=[A-ZÁÉÍÓÚÑ¿(•-])/).filter((o) => o.split(" ").length > 3);
  const largas = oraciones.filter((o) => o.split(" ").length > 40);
  const prom = oraciones.reduce((a, o) => a + o.split(" ").length, 0) / oraciones.length;
  const yo = (plano.match(/\by\/o\b/gi) ?? []).length;
  const remisiones = (plano.match(/\b(numeral|art[ií]culo|art\.|cl[aá]usula|inciso|literal)\s+\d+[°º]?(\.\d+)*/gi) ?? []).length;
  const remExt = (plano.match(/condiciones particulares|certificado de seguro|solicitud de seguro|cl[aá]usulas? adicional(es)?|anexo/gi) ?? []).length;
  const mayus = new Set((plano.match(/\b(?:[A-ZÁÉÍÓÚÑ]{3,}(?:\s+(?:DE|DEL|LA|EL|Y)?\s*[A-ZÁÉÍÓÚÑ]{3,}){0,3})\b/g) ?? []).filter((x) => x.length > 4));
  const paginas = (plano.match(/p[aá]gina \d+ de \d+/gi) ?? []).length;
  const montos = (plano.match(/(S\/|US\$)\s?\d/g) ?? []).length;
  const plazos = (plano.match(/\b\d+\s*\)?\s*d[ií]as (calendario|h[aá]biles|naturales)?/gi) ?? []).length;
  const leg = readability(t);
  console.log(`\n## ${n}\n  palabras ${leg.palabras} · INFLESZ ${leg.inflesz} (${leg.nivel}) · ${oraciones.length} oraciones, promedio ${prom.toFixed(1)} palabras, ${largas.length} con más de 40 (${Math.round(largas.length / oraciones.length * 100)}%)`);
  console.log(`  "y/o": ${yo} · remisiones internas (numeral/artículo N): ${remisiones} · remisiones a otros documentos: ${remExt} · términos en MAYÚSCULAS distintos: ${mayus.size} · "Página N de M": ${paginas} · montos: ${montos} · plazos en días: ${plazos}`);
  const ejYo = /[^.;]{0,60}\by\/o\b[^.;]{0,60}/.exec(plano)?.[0]; console.log(`  ej. y/o: «${ejYo?.trim()}»`);
  console.log(`  ej. oración larga (${largas[0]?.split(" ").length} palabras): «${largas[0]?.slice(0, 160)}…»`);
}
