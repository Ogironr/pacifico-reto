import { readFileSync, readdirSync } from "node:fs";
import { anonimizar } from "../lib/anonimizar.ts";
const D = process.argv[2];
for (const f of readdirSync(D)) {
  const t = readFileSync(`${D}/${f}`, "utf8");
  const a = anonimizar(t);
  console.log(`${f}: total ${a.total} ${JSON.stringify(a.reemplazos)}`);
  // contexto de cada marcador (sin datos originales)
  for (const m of a.texto.matchAll(/[^\n]{0,50}\[(NOMBRE|DOCUMENTO|CORREO|N\.° DE PÓLIZA|IMEI|TELÉFONO|DIRECCIÓN)[^\]]*\][^\n]{0,30}/g)) console.log("   · " + m[0].trim());
}
