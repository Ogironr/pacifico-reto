import { readFileSync, readdirSync } from "node:fs";
import { indexSource, validateItem, anchorToSource } from "../lib/validate.ts";
const D = process.argv[2];
for (const f of readdirSync(D).filter((x) => /\.r[12]\.json$/.test(x) && /VIAJERO|CELU/.test(x))) {
  const slug = f.replace(/\.r\d\.json$/, "");
  const src = readFileSync(`${D}/${slug}.txt`, "utf8");
  const idx = indexSource(src);
  const { resumen } = JSON.parse(readFileSync(`${D}/${f}`, "utf8"));
  console.log(`\n### ${f}`);
  for (const i of resumen.items) {
    let v = validateItem(idx, i.texto_claro, i.cita_literal);
    if (v.cita !== "verificada") { const a = anchorToSource(idx, i.cita_literal); if (a) v = validateItem(idx, i.texto_claro, a); }
    if (v.cita === "verificada") continue;
    // ¿dónde está lo más parecido en la fuente?
    const w = i.cita_literal.split(/\s+/).slice(0, 5).join(" ");
    const pos = src.indexOf(w.slice(0, 25));
    console.log(`- [${v.cita} ${Math.round(v.similitud*100)}%] CITA: ${i.cita_literal.slice(0, 150).replace(/\n/g," ")}`);
    if (pos >= 0) console.log(`    FUENTE: ${JSON.stringify(src.slice(pos, pos + 170))}`);
  }
}
