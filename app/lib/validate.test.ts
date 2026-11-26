import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { indexSource, validateItem, extractNumbers, findClauses, readability, anchorToSource } from "./validate.ts";

const SAMPLES = ["celular", "viaje", "tarjeta"].map((n) => readFileSync(`data/samples/${n}.txt`, "utf8"));

function sentences(src: string): string[] {
  return src
    .split(/(?<=\.)\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 60 && s.length < 400);
}

test("citas copiadas literalmente se verifican (aunque cambien saltos de línea y mayúsculas)", () => {
  for (const src of SAMPLES) {
    const idx = indexSource(src);
    const ss = sentences(src).slice(0, 40);
    assert.ok(ss.length > 10);
    for (const s of ss) {
      const variant = s.replace(/ /g, "\n").toUpperCase();
      const v = validateItem(idx, "texto", variant);
      assert.equal(v.cita, "verificada", s);
      assert.ok(v.rango);
      // el rango apunta al texto original correcto
      const clean = (x: string) => x.replace(/\s+/g, " ").toLowerCase().replace(/^[\s"'“”.,;:()\-]+|[\s"'“”.,;:()\-]+$/g, "");
      assert.equal(clean(src.slice(v.rango![0], v.rango![1])), clean(s));
    }
  }
});

test("citas inventadas NUNCA se verifican (100%)", () => {
  const invented = [
    "La compañía cubrirá el robo sin violencia ocurrido en cualquier lugar del mundo sin límite de monto.",
    "El asegurado podrá reclamar en cualquier momento sin plazo alguno y sin presentar documentos.",
    "No existe deducible ni franquicia para ningún tipo de siniestro cubierto por la presente póliza.",
    "La aseguradora devolverá el doble de la prima pagada si el cliente no utiliza el seguro.",
    "Se cubren los daños causados intencionalmente por el asegurado o sus familiares directos.",
  ];
  for (const src of SAMPLES) {
    const idx = indexSource(src);
    for (const c of invented) assert.notEqual(validateItem(idx, "x", c).cita, "verificada", c);
    // y mezclar dos fragmentos reales no contiguos tampoco pasa como verificada
    const ss = sentences(src);
    const frank = ss[3].slice(0, 80) + " " + ss[20].slice(-80);
    assert.notEqual(validateItem(idx, "x", frank).cita, "verificada");
  }
});

test("una palabra cambiada degrada a 'aproximada' o 'no_encontrada', nunca 'verificada'", () => {
  const src = SAMPLES[0];
  const idx = indexSource(src);
  const s = sentences(src).find((x) => / no /.test(x))!;
  const altered = s.replace(/ no /, " sí ");
  assert.notEqual(validateItem(idx, "x", altered).cita, "verificada");
});

test("el anclaje solo devuelve texto literal de la póliza y nunca ancla citas inventadas", () => {
  for (const src of SAMPLES) {
    const idx = indexSource(src);
    const ss = sentences(src);
    for (let k = 0; k + 1 < Math.min(ss.length, 30); k += 2) {
      // cita imperfecta: recortada y con "..." en medio
      const w = ss[k].split(" ");
      const imperfect = w.slice(1, Math.floor(w.length / 2)).join(" ") + " ... " + w.slice(Math.floor(w.length / 2) + 2).join(" ");
      const a = anchorToSource(idx, imperfect);
      if (a) assert.equal(validateItem(idx, "x", a).cita, "verificada", a);
    }
    for (const c of [
      "La compañía cubrirá el robo sin violencia ocurrido en cualquier lugar del mundo sin límite de monto.",
      "No existe deducible ni franquicia para ningún tipo de siniestro cubierto por la presente póliza.",
    ])
      assert.equal(anchorToSource(idx, c), null);
  }
});

test("cifras del texto claro deben estar en la cita", () => {
  const src = "El deducible será de S/ 150.00 por evento y el aviso deberá realizarse dentro de los treinta (30) días calendario.";
  const idx = indexSource(src);
  const ok = validateItem(idx, "Pagas S/ 150 por evento y avisas en 30 días.", src);
  assert.deepEqual(ok.cifrasSinRespaldo, []);
  const bad = validateItem(idx, "Pagas S/ 200 por evento y avisas en 60 días.", src);
  assert.deepEqual(bad.cifrasSinRespaldo.sort(), ["200", "60"]);
});

test("extractNumbers normaliza separadores y decimales .00", () => {
  assert.deepEqual(extractNumbers("S/ 1,500.00"), ["1500"]);
  assert.deepEqual(extractNumbers("US$ 1.500"), ["1500"]);
  assert.deepEqual(extractNumbers("entre 30, 48 y 72 horas"), ["30", "48", "72"]);
  assert.deepEqual(extractNumbers("S/ 29.90 mensuales"), ["2990"]);
});

test("formato de PDF real: viñetas y 'Página N de M' no rompen una cita literal", () => {
  const src = "No se pagará indemnización en los siguientes casos:\n• Equipaje dañado pero no robado o perdido.\n• Robo cometido por el ASEGURADO.\n" +
    "El ASEGURADO puede anular la póliza sin penalidad, siempre que:\n\nPágina 11 de 13\n• Lo haga dentro de los 15 días calendario.";
  const idx = indexSource(src);
  assert.equal(validateItem(idx, "x", "No se pagará indemnización en los siguientes casos: Equipaje dañado pero no robado o perdido.").cita, "verificada");
  assert.equal(validateItem(idx, "x", "puede anular la póliza sin penalidad, siempre que: Lo haga dentro de los 15 días calendario").cita, "verificada");
});

test("valores de tabla con cifras de 4+ palabras se verifican; 'LA COMPAÑÍA' no", () => {
  const idx = indexSource("SUMA ASEGURADA S/ 3000\nMONTO DE INDEMNIZACIÓN* S/ 1950\nLA COMPAÑÍA pagará la indemnización.");
  assert.equal(validateItem(idx, "x", "SUMA ASEGURADA S/ 3000").cita, "verificada");
  assert.notEqual(validateItem(idx, "x", "LA COMPAÑÍA").cita, "verificada");
});

test("citas en fragmentos: válidas solo si cada fragmento existe literalmente y en orden", () => {
  const src = "El ASEGURADO puede presentar reclamos a través de los canales de atención. También puede acudir a la Defensoría del Asegurado gratuitamente. Asimismo, puede acudir a la Superintendencia de Banca y Seguros.";
  const idx = indexSource(src);
  const ok = validateItem(idx, "x", "puede presentar reclamos a través de los canales... acudir a la Defensoría del Asegurado... acudir a la Superintendencia de Banca");
  assert.equal(ok.cita, "verificada");
  assert.equal(ok.fragmentos, 3);
  // fuera de orden
  assert.notEqual(validateItem(idx, "x", "acudir a la Superintendencia de Banca... puede presentar reclamos a través de los canales").cita, "verificada");
  // un fragmento inventado
  assert.notEqual(validateItem(idx, "x", "puede presentar reclamos a través de los canales... sin ningún plazo ni requisito adicional").cita, "verificada");
});

test("cita compuesta: ítems no consecutivos de una misma lista sí; secciones lejanas o inventados no", () => {
  const lista = "EXCLUSIONES\n• Equipaje dañado pero no robado o perdido.\n• Robo cometido por el ASEGURADO o en complicidad.\n• Confiscación por autoridades aduaneras.\n";
  const relleno = "Texto de otra sección que no tiene relación con las exclusiones anteriores. ".repeat(30);
  const src = lista + relleno + "COBERTURAS\nSe cubre el robo del equipaje durante el viaje.";
  const idx = indexSource(src);
  const v = validateItem(idx, "x", "Equipaje dañado pero no robado o perdido. Confiscación por autoridades aduaneras.");
  assert.equal(v.cita, "verificada");
  assert.equal(v.fragmentos, 2);
  // mezclar una exclusión con una cobertura de otra sección lejana: no
  assert.notEqual(validateItem(idx, "x", "Equipaje dañado pero no robado o perdido. Se cubre el robo del equipaje durante el viaje.").cita, "verificada");
  // un ítem inventado: no
  assert.notEqual(validateItem(idx, "x", "Equipaje dañado pero no robado o perdido. Robo de joyas sin denuncia policial previa.").cita, "verificada");
  // orden invertido: no
  assert.notEqual(validateItem(idx, "x", "Confiscación por autoridades aduaneras. Equipaje dañado pero no robado o perdido.").cita, "verificada");
});

test("citas genéricas muy cortas no cuentan como respaldo", () => {
  const idx = indexSource(SAMPLES[0]);
  assert.notEqual(validateItem(idx, "x", "LA COMPAÑÍA").cita, "verificada");
});

test("'una' en el texto claro no exige la cifra 1", () => {
  const src = "El asegurado deberá presentar la denuncia policial ante la comisaría correspondiente.";
  const v = validateItem(indexSource(src), "Presenta una denuncia en la comisaría.", src);
  assert.deepEqual(v.cifrasSinRespaldo, []);
});

test("detecta artículos y la legibilidad del resumen supera a la de la póliza", () => {
  for (const src of SAMPLES) assert.ok(findClauses(src).length >= 5);
  const legal = readability(SAMPLES[0]).inflesz;
  const claro = readability("Si te roban el celular con violencia, te pagamos. Avisa en 48 horas. Llama al número de la póliza.").inflesz;
  assert.ok(claro > legal, `${claro} > ${legal}`);
});

test("Cifra respaldada por el anexo de curación certificado (y no por números de orden del anexo)", async () => {
  const { MARCA_ANEXO } = await import("./observaciones.ts");
  const base = "Se cubrirán las compras no reconocidas hasta XX horas previas al bloqueo de la tarjeta del asegurado.";
  const anexo = `${MARCA_ANEXO}\nRevisado por Ana.\n1. Criterio de Legal: la expresión y/o se lee de forma inclusiva.\n2. Dato del socio: donde la póliza dice XX horas antes del bloqueo, el plazo es de 72 horas.`;
  const idx = indexSource(`${base}\n\n${anexo}`);
  const cita = "Se cubrirán las compras no reconocidas hasta XX horas previas al bloqueo";
  const ok = validateItem(idx, "Te cubrimos las compras hasta 72 horas antes del bloqueo.", cita);
  assert.equal(ok.cita, "verificada");
  assert.deepEqual(ok.cifrasSinRespaldo, []);
  assert.equal(ok.cifrasDelAnexo?.[0].cifra, "72");
  // Una cifra que no está ni en la cita ni en el anexo sigue bloqueada.
  const mal = validateItem(idx, "Te cubrimos las compras hasta 48 horas antes del bloqueo.", cita);
  assert.deepEqual(mal.cifrasSinRespaldo, ["48"]);
  // El número de orden de la línea del anexo ("2.") no respalda la cifra 2.
  const orden = validateItem(idx, "Tienes 2 días para avisar.", cita);
  assert.deepEqual(orden.cifrasSinRespaldo, ["2"]);
  // Sin anexo, no cambia nada.
  const sin = validateItem(indexSource(base), "Te cubrimos las compras hasta 72 horas antes del bloqueo.", cita);
  assert.deepEqual(sin.cifrasSinRespaldo, ["72"]);
});

test("Cita aproximada: se ubica en el pasaje real, no en el índice que repite el título", () => {
  const indice = "ÍNDICE\nARTÍCULO 11º AVISO DEL SINIESTRO Y PROCEDIMIENTO PARA SOLICITAR LA COBERTURA\nARTÍCULO 12º AJUSTE DE PRIMAS\n";
  const relleno = "Texto de otras cláusulas del contrato sin relación con el siniestro. ".repeat(20);
  const pasaje = "Para solicitar la cobertura de su siniestro deberá presentar en las oficinas de PACIFICO SEGUROS los siguientes documentos en original: reporte de siniestros, denuncia policial y estado de cuenta.";
  const fuente = `${indice}${relleno}\n${pasaje}\n${relleno}`;
  const idx = indexSource(fuente);
  // la IA cambió una palabra («deberá entregar» en vez de «deberá presentar»): es aproximada
  const cita = "Para solicitar la cobertura de su siniestro deberá entregar en las oficinas de PACIFICO SEGUROS los siguientes documentos en original: reporte de siniestros, denuncia policial y estado de cuenta.";
  const v = validateItem(idx, "Entrega los documentos en las oficinas.", cita);
  assert.notEqual(v.cita, "verificada"); // no es literal: lo revisa Legal
  assert.ok(v.rango, "debe ubicar la cita");
  const resaltado = fuente.slice(v.rango![0], v.rango![1]);
  assert.ok(v.rango![0] > fuente.indexOf(relleno), "no debe resaltar el índice");
  assert.match(resaltado, /deberá presentar en las oficinas/);
});
