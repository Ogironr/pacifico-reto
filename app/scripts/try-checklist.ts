import { readFileSync, readdirSync } from "node:fs";
import { checklistSecciones } from "../lib/curate.ts";
const D = process.argv[2];
const docs: [string, string][] = readdirSync(D).map((f) => [f, readFileSync(`${D}/${f}`, "utf8")]);
for (const id of ["celular", "viaje", "tarjeta"]) docs.push(["FICT " + id, readFileSync(`public/samples/${id}.txt`, "utf8")]);
for (const [n, t] of docs) {
  const c = checklistSecciones(t);
  console.log(`${n}: ${c.items.map((i) => (i.encontrada ? "✓" : "✗") + i.clave).join(" ")} | faltan críticas: ${c.faltanCriticas.join(", ") || "ninguna"}`);
  for (const i of c.items.filter((x) => x.critica)) console.log(`    ${i.clave}: ${(i.cita ?? "—").slice(0, 110)}`);
}
