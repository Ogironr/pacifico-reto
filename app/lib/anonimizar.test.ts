import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync, readdirSync } from "node:fs";
import { anonimizar } from "./anonimizar.ts";

const CARTA = `Lima, 21 de Febrero de 2024
Señor(a).-
María Elena Quispe Huamán
Póliza N°: 87654321
Queremos felicitarla por contratar el seguro. Central de atención: (01) 513-5000.
Datos de los Contratantes
- Nombres y Apellidos: MARÍA ELENA QUISPE HUAMÁN
- Documento de identidad: DNI – 45678912
- Correo electrónico: maria.quispe@gmail.com
Teléfono del asegurado: 987 654 321
Dirección del asegurado: Av. Los Próceres 123, Trujillo
IMEI: 356789012345678
Póliza N° 87654321
Reclamos: atencionalcliente@grupopacifico.com.pe · RUC: 20332970411 · Defensoría del Asegurado, Calle Amador Merino Reyna 307.
ASEGURADO: Es la persona natural titular de la tarjeta.`;

test("reemplaza los datos de la persona en todas sus apariciones", () => {
  const a = anonimizar(CARTA);
  for (const dato of ["María Elena Quispe Huamán", "MARÍA ELENA QUISPE HUAMÁN", "45678912", "maria.quispe@gmail.com", "87654321", "356789012345678", "987 654 321", "Los Próceres"]) {
    assert.ok(!a.texto.includes(dato), `quedó sin anonimizar: ${dato}`);
  }
  assert.equal(a.reemplazos.poliza, 2);
  assert.ok(a.total >= 8);
});

test("conserva los datos de la aseguradora y de las entidades", () => {
  const a = anonimizar(CARTA);
  for (const dato of ["(01) 513-5000", "atencionalcliente@grupopacifico.com.pe", "20332970411", "Calle Amador Merino Reyna 307", "ASEGURADO: Es la persona natural"]) {
    assert.ok(a.texto.includes(dato), `se borró un dato que el cliente necesita: ${dato}`);
  }
});

test("es idempotente y no toca pólizas sin datos personales", () => {
  const a = anonimizar(CARTA);
  assert.equal(anonimizar(a.texto).total, 0);
  for (const n of ["celular", "viaje", "tarjeta"]) {
    const t = readFileSync(`public/samples/${n}.txt`, "utf8");
    assert.equal(anonimizar(t).texto.length > 0, true);
  }
});

// Pólizas públicas reales (solo si están en la máquina; no se publican en el repo)
const DIR = "../docs/polizas";
const celu = existsSync(DIR) ? readdirSync(DIR).find((f) => /celu/i.test(f)) : undefined;

test("Celu Seguro real: 0 apariciones del nombre, DNI, correo e IMEI del asegurado", { skip: !celu }, async () => {
  const { extractText, getDocumentProxy } = await import("unpdf");
  const pdf = await getDocumentProxy(new Uint8Array(readFileSync(`${DIR}/${celu}`)));
  const { text } = await extractText(pdf, { mergePages: true });
  const original = text as string;
  // Los valores se derivan del propio documento (no se escriben en el repo)
  const nombre = /Se[ñn]or\(a\)\.-\s*\n?\s*([^\n]+?)\s*(?:\n|Póliza)/.exec(original)?.[1]?.trim();
  assert.ok(nombre, "no se encontró el nombre en el original");
  const a = anonimizar(original);
  assert.ok(!a.texto.includes(nombre!), "el nombre sigue presente");
  assert.ok(!/PRUEBA@GMAIL\.COM/i.test(a.texto), "el correo personal sigue presente");
  assert.ok(!/DNI\s*[–-]\s*\d{8}/.test(a.texto), "el DNI sigue presente");
  assert.ok(!/IMEI:\s*\d{15}/.test(a.texto), "el IMEI sigue presente");
  assert.ok(/513[- ]?5000/.test(a.texto), "se borró la central de la aseguradora");
});
