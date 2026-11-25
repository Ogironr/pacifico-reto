// Genera public/samples/<id>.json llamando a la app local (npm run dev).
// Uso: node scripts/precompute.mjs [celular viaje tarjeta]
import { readFileSync, writeFileSync } from "node:fs";

const base = process.env.BASE_URL ?? "http://localhost:3000";
const ids = process.argv.slice(2).length ? process.argv.slice(2) : ["celular", "viaje", "tarjeta"];

for (const id of ids) {
  const text = readFileSync(`public/samples/${id}.txt`, "utf8");
  const t0 = Date.now();
  const res = await fetch(`${base}/api/simplify`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-access-code": process.env.ACCESS_CODE ?? "" },
    body: JSON.stringify({ text, tono: "tu" }),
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
