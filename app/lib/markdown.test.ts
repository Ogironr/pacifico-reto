import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { aMarkdown } from "./markdown.ts";
import { normalize } from "./validate.ts";

const leer = (id: string) => readFileSync(new URL(`../public/samples/${id}.txt`, import.meta.url), "utf8");
const palabras = (s: string) => normalize(s).replace(/[^a-z0-9ñ ]/g, " ").split(/\s+/).filter(Boolean);

test("Quita el índice: cada título de artículo aparece una sola vez", () => {
  const md = aMarkdown(leer("tarjeta-plus"));
  assert.ok(!/^(í|i)ndice$/im.test(md));
  assert.equal((md.match(/ART[IÍ]CULO 11[º°] AVISO DEL SINIESTRO/g) ?? []).length, 1);
  assert.match(md, /^### ART[IÍ]CULO 11[º°] AVISO DEL SINIESTRO/m);
  assert.match(md, /^## CAP[IÍ]TULO I: COBERTURAS/m);
});

test("Quita «Página N de M» y une las líneas cortadas", () => {
  const md = aMarkdown(leer("celu"));
  assert.ok(!/p[aá]gina \d+ de \d+/i.test(md));
  const viajero = aMarkdown(leer("viajero"));
  assert.match(viajero, /De acuerdo con la solicitud presentada por el CONTRATANTE y\/o ASEGURADO — cuya veracidad/);
});

test("No pierde palabras del contrato: solo salen el índice y la maquetación", () => {
  for (const id of ["tarjeta-plus", "celu", "viajero"]) {
    const raw = leer(id);
    const md = aMarkdown(raw);
    const sinMaquetacion = raw.replace(/p[aá]gina\s+\d+\s+de\s+\d+/gi, "");
    const faltan = palabras(sinMaquetacion).length - palabras(md).length;
    // lo único que puede faltar es el índice (Tarjeta Plus: ~180 palabras)
    assert.ok(faltan >= 0 && faltan < 200, `${id}: faltan ${faltan} palabras`);
  }
});

test("Es idempotente", () => {
  for (const id of ["tarjeta-plus", "celu", "viajero"]) {
    const md = aMarkdown(leer(id));
    assert.equal(aMarkdown(md), md);
  }
});

test("Las filas cortas de una tabla no se unen", () => {
  const md = aMarkdown("MONEDA NUEVOS SOLES\nSUMA ASEGURADA S/ 3000\nMONTO DE INDEMNIZACIÓN* S/ 1950\n");
  assert.equal(md.trim().split(/\n\n/).length, 3);
});
