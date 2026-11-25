import { readFileSync } from "node:fs";
import { indexSource, validateItem, anchorToSource } from "../lib/validate.ts";
for (const id of process.argv.slice(2)) {
  const src = readFileSync(`public/samples/${id}.txt`, "utf8");
  const { resumen, meta } = JSON.parse(readFileSync(`public/samples/${id}.json`, "utf8"));
  const idx = indexSource(src);
  const res = resumen.items.map((i: any) => { let v = validateItem(idx, i.texto_claro, i.cita_literal); let anc = false; if (v.cita !== "verificada") { const a = anchorToSource(idx, i.cita_literal); if (a) { const v2 = validateItem(idx, i.texto_claro, a); if (v2.cita === "verificada") { v = v2; anc = true; } } } return { i, v, anc }; });
  const ancl = res.filter((r: any) => r.anc).length; console.log("ancladas:", ancl);
  const by: Record<string, number> = {};
  for (const r of res) by[r.i.seccion] = (by[r.i.seccion] ?? 0) + 1;
  const ver = res.filter((r: any) => r.v.cita === "verificada").length;
  const cif = res.filter((r: any) => r.v.cifrasSinRespaldo.length).length;
  console.log(`\n== ${id}: ${res.length} ítems, citas verificadas ${ver} (${Math.round(ver/res.length*100)}%), con cifra sin respaldo ${cif}, ${meta.segundos}s`);
  console.log("por sección:", JSON.stringify(by));
  for (const r of res.filter((r: any) => r.v.cita !== "verificada" || r.v.cifrasSinRespaldo.length))
    console.log(`- [${r.v.cita} ${Math.round(r.v.similitud*100)}%] [cifras:${r.v.cifrasSinRespaldo}] ${r.i.titulo} :: "${r.i.cita_literal.slice(0,140)}"`);
}
