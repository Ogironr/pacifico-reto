// Prueba de corte del consejo: cada póliza pública que pasa los candados se genera
// N veces seguidas contra la app (Docker). Criterio: < 60 s y >= 94 % de citas verificadas.
// Uso (desde app/): node --experimental-strip-types scripts/corte.ts <carpeta-pdfs> <carpeta-salida> [rondas]
import { readFileSync, readdirSync, writeFileSync, mkdirSync } from "node:fs";
import { indexSource, validateItem, anchorToSource, readability } from "../lib/validate.ts";

const base = process.env.BASE_URL ?? "http://localhost:3000";
const [dir = "../docs/polizas", out = "corte-out", rondasArg = "3"] = process.argv.slice(2);
const rondas = Number(rondasArg);
mkdirSync(out, { recursive: true });

const post = (url: string, body: unknown) =>
  fetch(`${base}${url}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

function verificadas(src: string, items: { texto_claro: string; cita_literal: string }[]) {
  const idx = indexSource(src);
  let ok = 0;
  for (const i of items) {
    let v = validateItem(idx, i.texto_claro, i.cita_literal);
    if (v.cita !== "verificada") {
      const a = anchorToSource(idx, i.cita_literal);
      if (a) v = validateItem(idx, i.texto_claro, a);
    }
    if (v.cita === "verificada") ok++;
  }
  return items.length ? ok / items.length : 0;
}

let fallas = 0;
const filas: string[] = [];
for (const f of readdirSync(dir).filter((x) => x.toLowerCase().endsWith(".pdf"))) {
  const fd = new FormData();
  fd.append("file", new Blob([readFileSync(`${dir}/${f}`)], { type: "application/pdf" }), f);
  const ex = await (await fetch(`${base}/api/extract`, { method: "POST", body: fd })).json();
  // Paso 2: las observaciones se resuelven con las respuestas de ejemplo (en la app las da Legal o el socio).
  const cur = await (await post("/api/curate", { text: ex.text })).json();
  const resoluciones = Object.fromEntries((cur.observaciones ?? []).map((o: { id: string; demo: unknown }) => [o.id, o.demo]));
  const val = await (await post("/api/validate-source", { text: ex.text, revisor: "Prueba de corte", resoluciones })).json();
  if (val.error) {
    console.log(`${f}: no pasa los candados (esperado si es material comercial): ${val.error.slice(0, 90)}`);
    continue;
  }
  const slug = f.replace(/\.pdf$/i, "").replace(/[^\w-]+/g, "_");
  writeFileSync(`${out}/${slug}.txt`, val.texto); // texto curado y anonimizado
  for (let r = 1; r <= rondas; r++) {
    const t0 = Date.now();
    const res = await post("/api/simplify", { text: val.texto, tono: "tu", validacion: val.validacion });
    const lines = (await res.text()).split("\n").filter(Boolean).map((l) => JSON.parse(l));
    const result = lines.find((l) => l.type === "result");
    const seg = Math.round((Date.now() - t0) / 1000);
    if (!result) {
      fallas++;
      filas.push(`${f} · ronda ${r} · ERROR ${res.status} ${JSON.stringify(lines.at(-1) ?? {}).slice(0, 120)}`);
      continue;
    }
    const pct = verificadas(val.texto, result.resumen.items);
    const plain = [result.resumen.en_una_frase, ...result.resumen.items.map((i: { titulo: string; texto_claro: string }) => `${i.titulo}. ${i.texto_claro}`)].join("\n");
    const a = readability(val.texto), b = readability(plain);
    const pasa = seg < 60 && pct >= 0.94;
    if (!pasa) fallas++;
    filas.push(
      `${f} · ronda ${r} · ${seg}s · ${result.resumen.items.length} ítems · ${Math.round(pct * 100)}% citas · palabras ${a.palabras}→${b.palabras} · INFLESZ ${a.inflesz}→${b.inflesz} · ${pasa ? "PASA" : "NO PASA"}`,
    );
    writeFileSync(`${out}/${slug}.r${r}.json`, JSON.stringify({ resumen: result.resumen, meta: result.meta }, null, 2));
    console.log(filas.at(-1));
  }
}
console.log(`\n=== RESUMEN ===\n${filas.join("\n")}\n\nVeredicto del corte: ${fallas === 0 ? "PASA (se presenta B)" : `NO PASA (${fallas} corridas fuera de criterio)`}`);
