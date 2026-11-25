import { readFileSync } from "node:fs";
import { readability, indexSource, validateItem, anchorToSource } from "../lib/validate.ts";
for (const id of ["celu", "viajero", "tarjeta-plus"]) {
  const src = readFileSync(`public/samples/${id}.txt`, "utf8");
  const { resumen, meta } = JSON.parse(readFileSync(`public/samples/${id}.json`, "utf8"));
  const plain = [resumen.en_una_frase, ...resumen.items.map((i: any) => `${i.titulo}. ${i.texto_claro}`)].join("\n");
  const a = readability(src), b = readability(plain);
  const idx = indexSource(src);
  let ver = 0;
  for (const i of resumen.items) { let v = validateItem(idx, i.texto_claro, i.cita_literal); if (v.cita !== "verificada") { const an = anchorToSource(idx, i.cita_literal); if (an) v = validateItem(idx, i.texto_claro, an); } if (v.cita === "verificada") ver++; }
  console.log(`${id}: INFLESZ ${a.inflesz} (${a.nivel}) -> ${b.inflesz} (${b.nivel}) | palabras ${a.palabras} -> ${b.palabras} | items ${resumen.items.length} | verificadas ${Math.round(ver/resumen.items.length*100)}% | ${meta.segundos}s`);
}
