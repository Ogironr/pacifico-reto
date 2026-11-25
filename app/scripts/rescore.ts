// Re-puntúa resultados ya generados (sin llamar al modelo) con el validador actual.
import { readFileSync, readdirSync } from "node:fs";
import { indexSource, validateItem, anchorToSource } from "../lib/validate.ts";
const D = process.argv[2];
let fallas = 0;
for (const f of readdirSync(D).filter((x) => /\.r\d\.json$/.test(x)).sort()) {
  const slug = f.replace(/\.r\d\.json$/, "");
  const src = readFileSync(`${D}/${slug}.txt`, "utf8");
  const idx = indexSource(src);
  const { resumen, meta } = JSON.parse(readFileSync(`${D}/${f}`, "utf8"));
  let ok = 0; const malos: string[] = [];
  for (const i of resumen.items) {
    let v = validateItem(idx, i.texto_claro, i.cita_literal);
    if (v.cita !== "verificada") { const a = anchorToSource(idx, i.cita_literal); if (a) v = validateItem(idx, i.texto_claro, a); }
    if (v.cita === "verificada") ok++; else malos.push(i.cita_literal.slice(0, 70));
  }
  const pct = ok / resumen.items.length;
  const pasa = meta.segundos < 60 && pct >= 0.94;
  if (!pasa) fallas++;
  console.log(`${f.padEnd(62)} ${String(meta.segundos).padStart(3)}s  ${ok}/${resumen.items.length} = ${Math.round(pct * 100)}%  ${pasa ? "PASA" : "NO PASA"}`);
  for (const m of malos) console.log(`      sin verificar: ${m}`);
}
console.log(`\nVeredicto: ${fallas === 0 ? "PASA" : `${fallas} corridas fuera de criterio`}`);
