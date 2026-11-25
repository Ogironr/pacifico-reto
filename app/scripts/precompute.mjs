// Genera public/samples/<id>.json llamando a la app local (npm run dev).
// Uso: node scripts/precompute.mjs [celular viaje tarjeta]
import { readFileSync, writeFileSync } from "node:fs";

const base = process.env.BASE_URL ?? "http://localhost:3000";
const ids = process.argv.slice(2).length ? process.argv.slice(2) : ["celu", "viajero", "tarjeta-plus"];

for (const id of ids) {
  const raw = readFileSync(`public/samples/${id}.txt`, "utf8");
  // Paso 2: las observaciones se resuelven con las respuestas de ejemplo y Legal certifica
  // la fuente antes de generar (aquí el "revisor" es el script).
  const cur = await (
    await fetch(`${base}/api/curate`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text: raw }) })
  ).json();
  const resoluciones = Object.fromEntries((cur.observaciones ?? []).map((o) => [o.id, o.demo]));
  const v = await (
    await fetch(`${base}/api/validate-source`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: raw, revisor: process.env.REVISOR ?? "Precálculo de demo", resoluciones }),
    })
  ).json();
  if (v.error) {
    console.error(id, "NO VALIDADA:", v.error);
    continue;
  }
  const text = v.texto;
  const t0 = Date.now();
  const res = await fetch(`${base}/api/simplify`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-access-code": process.env.ACCESS_CODE ?? "" },
    body: JSON.stringify({ text, guia: process.env.GUIA ?? "cercana", validacion: v.validacion }),
  });
  const lines = (await res.text()).split("\n").filter(Boolean).map((l) => JSON.parse(l));
  const result = lines.find((l) => l.type === "result");
  if (!result) {
    console.error(id, "ERROR", lines.at(-1));
    continue;
  }
  writeFileSync(`public/samples/${id}.json`, JSON.stringify({ resumen: result.resumen, meta: result.meta }, null, 2));
  console.log(id, `${Math.round((Date.now() - t0) / 1000)}s`, `${result.resumen.items.length} ítems`, result.meta);
}
