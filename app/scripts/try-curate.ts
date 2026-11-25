import { readFileSync, readdirSync } from "node:fs";
import { clasificarDocumento, detectarTensiones } from "../lib/curate.ts";
const sets: [string,string][] = [];
const D = process.argv[2];
for (const f of readdirSync(D)) sets.push(["REAL " + f, readFileSync(D + "/" + f, "utf8")]);
for (const id of ["celular","viaje","tarjeta"]) sets.push(["FICT " + id, readFileSync(`public/samples/${id}.txt`, "utf8")]);
for (const [n, t] of sets) {
  const c = clasificarDocumento(t);
  console.log(`\n${n}: ${c.tipo} | bloquea=${c.bloquea} | contractuales=${c.senalesContractuales.map(s=>s.nombre).join(", ")} | comerciales=${c.senalesComerciales.map(s=>s.nombre).join(", ")}\n  razón: ${c.razon.slice(0,220)}`);
  for (const x of detectarTensiones(t)) console.log(`  TENSIÓN [${x.tema}]\n    cubre: ${x.cubre.slice(0,160)}\n    excluye: ${x.excluye.slice(0,160)}`);
}
