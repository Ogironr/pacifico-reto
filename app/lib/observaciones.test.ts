import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { detectarObservaciones, faltantes, construirAnexo, resolucionesDemo, separarAnexo, MARCA_ANEXO } from "./observaciones.ts";

const leer = (id: string) => readFileSync(new URL(`../public/samples/${id}.txt`, import.meta.url), "utf8");

test("Tarjeta Plus: «y/o» y remisiones para Legal; plazos XX, montos y entidad para el socio", () => {
  const obs = detectarObservaciones(leer("tarjeta-plus"));
  const ids = obs.map((o) => o.id);
  assert.ok(ids.includes("y_o"));
  assert.ok(ids.includes("remisiones"));
  assert.ok(ids.includes("montos"));
  assert.ok(ids.includes("entidad"));
  const plazos = obs.filter((o) => o.id.startsWith("plazo-"));
  assert.ok(plazos.length >= 2, "agrupa los «XX» por unidad y sentido");
  assert.equal(plazos.reduce((n, o) => n + o.conteo, 0), 10, "los 10 «XX» del documento quedan cubiertos");
  assert.ok(obs.filter((o) => o.responsable === "Socio").every((o) => o.campos?.length));
  assert.ok(obs.filter((o) => o.responsable === "Legal").every((o) => o.opciones?.length));
});

test("Celu (paquete con particulares): no pide montos al socio", () => {
  const ids = detectarObservaciones(leer("celu")).map((o) => o.id);
  assert.ok(!ids.includes("montos"));
  assert.ok(!ids.some((i) => i.startsWith("plazo-")));
});

test("Remisiones: cuenta frases que remiten, no los títulos de artículo", () => {
  const t = "ARTÍCULO 1° DEFINICIONES\nArtículo 2° COBERTURAS\n".repeat(5) + "Aplica lo señalado en el numeral 3 de estas condiciones.";
  const rem = detectarObservaciones(t).find((o) => o.id === "remisiones");
  assert.equal(rem?.conteo, 1);
});

test("Sin resolver todas las observaciones, faltan; con respuestas válidas, no", () => {
  const obs = detectarObservaciones(leer("tarjeta-plus"));
  assert.equal(faltantes(obs, {}).length, obs.length);
  const demo = resolucionesDemo(obs);
  assert.equal(faltantes(obs, demo).length, 0);
  // Un plazo debe ser un número; una opción debe ser una de las ofrecidas.
  const plazo = obs.find((o) => o.id.startsWith("plazo-"))!;
  assert.equal(faltantes(obs, { ...demo, [plazo.id]: { valores: { cantidad: "muchas" } } }).length, 1);
  assert.equal(faltantes(obs, { ...demo, y_o: { opcion: "lo que diga la IA" } }).length, 1);
});

test("El anexo se agrega a la fuente y no genera observaciones nuevas", () => {
  const t = leer("tarjeta-plus");
  const obs = detectarObservaciones(t);
  const anexo = construirAnexo(obs, resolucionesDemo(obs), "Revisora Demo");
  assert.ok(anexo.startsWith(`## ${MARCA_ANEXO}`));
  assert.match(anexo, /el plazo es de 72 horas/);
  assert.match(anexo, /la prima del plan es S\/ 9\.90 mensuales/);
  const conAnexo = `${t}\n\n${anexo}`;
  assert.equal(separarAnexo(conAnexo).base, t.trimEnd());
  assert.deepEqual(detectarObservaciones(conAnexo).map((o) => o.id), obs.map((o) => o.id));
});
