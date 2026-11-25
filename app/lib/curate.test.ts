import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync, readdirSync } from "node:fs";
import { clasificarDocumento, detectarTensiones, checklistSecciones } from "./curate.ts";

const FICTICIAS = ["celular", "viaje", "tarjeta"].map((n) => readFileSync(`public/samples/${n}.txt`, "utf8"));

const FICHA_COMERCIAL = `Seguro de Protección de Tarjetas
Es un seguro para proteger tus tarjetas de crédito o débito ante un robo, hurto, extravío y otros.
Principales beneficios: Conoce los principales beneficios que te ofrece el seguro.
Cobertura ante uso indebido de las tarjetas por fraude, incluyendo el "cambiazo". (*)
(*) Aplican restricciones. Priman los términos y condiciones establecidos en la póliza de seguros.
Ventajas adicionales: los siniestros son atendidos rápidamente.
¿Qué NO cubre este seguro? 1. Fraude o estafa de cualquier tipo, como el uso no autorizado a través de Internet.`;

test("las pólizas contractuales pasan el candado 1", () => {
  for (const t of FICTICIAS) {
    const c = clasificarDocumento(t);
    assert.equal(c.bloquea, false, c.razon);
    assert.ok(["paquete_contractual", "condicionado"].includes(c.tipo));
  }
});

test("la ficha comercial se bloquea con la razón citada literalmente", () => {
  const c = clasificarDocumento(FICHA_COMERCIAL);
  assert.equal(c.tipo, "comercial");
  assert.equal(c.bloquea, true);
  assert.match(c.razon, /Priman los términos y condiciones/);
});

test("un texto cualquiera no se reconoce como póliza", () => {
  const c = clasificarDocumento("Receta de cocina. Mezclar harina, huevos y leche. Hornear 30 minutos. ".repeat(20));
  assert.equal(c.tipo, "no_identificado");
  assert.equal(c.bloquea, true);
});

test("detecta la tensión cubre-fraude / excluye-fraude de cualquier tipo", () => {
  const t = detectarTensiones(FICHA_COMERCIAL);
  assert.equal(t.length, 1);
  assert.equal(t[0].tema, "fraude");
  assert.match(t[0].cubre, /cambiazo/);
  assert.match(t[0].excluye, /de cualquier tipo/);
});

test("las exclusiones condicionadas no se reportan como tensión", () => {
  for (const t of FICTICIAS) assert.deepEqual(detectarTensiones(t), []);
});

test("candado 4: las pólizas completas traen las secciones críticas", () => {
  for (const t of FICTICIAS) {
    const c = checklistSecciones(t);
    assert.deepEqual(c.faltanCriticas, []);
    for (const i of c.items.filter((x) => x.critica)) assert.ok(i.cita && t.includes(i.cita.slice(0, 20)), `cita no literal: ${i.cita}`);
  }
});

test("candado 4: detecta secciones críticas faltantes y prefiere títulos", () => {
  const t = "CONDICIONES GENERALES\nCAPÍTULO I: COBERTURAS\nSe cubre el robo con violencia.\nLa prima se paga mensualmente.";
  const c = checklistSecciones(t);
  assert.deepEqual(c.faltanCriticas, ["Qué no cubre (exclusiones)", "Qué hacer ante un siniestro"]);
  assert.equal(c.items.find((i) => i.clave === "cobertura")!.cita, "CAPÍTULO I: COBERTURAS");
});

// Pólizas públicas reales: solo si están en la máquina (no se publican en el repo).
const DIR = "../docs/polizas";
const pdfs = existsSync(DIR) ? readdirSync(DIR).filter((f) => f.toLowerCase().endsWith(".pdf")) : [];

test("pólizas públicas reales: la ficha comercial se bloquea; los condicionados pasan", { skip: pdfs.length === 0 }, async () => {
  const { extractText, getDocumentProxy } = await import("unpdf");
  for (const f of pdfs) {
    const pdf = await getDocumentProxy(new Uint8Array(readFileSync(`${DIR}/${f}`)));
    const { text } = await extractText(pdf, { mergePages: true });
    const c = clasificarDocumento(text as string);
    if (/coberturas\.pdf$/i.test(f)) {
      // la ficha comercial ("proteccion-de-tarjeta-coberturas.pdf")
      assert.equal(c.tipo, "comercial", f);
      assert.equal(detectarTensiones(text as string)[0]?.tema, "fraude");
    } else {
      assert.equal(c.bloquea, false, `${f}: ${c.razon}`);
    }
  }
});
