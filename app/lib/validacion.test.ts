import { test } from "node:test";
import assert from "node:assert/strict";
import { firmarValidacion, verificarValidacion } from "./validacion.ts";

process.env.VALIDATION_SECRET = "secreto-de-prueba-de-32-caracteres!!";
const TEXTO = "CONDICIONES GENERALES ... texto curado de la póliza ".repeat(20);

test("una validación auténtica sobre el mismo texto pasa", () => {
  const v = firmarValidacion(TEXTO, "Ana Legal");
  assert.deepEqual(verificarValidacion(TEXTO, v), { ok: true });
});

test("sin validación: 428", () => {
  const r = verificarValidacion(TEXTO, undefined);
  assert.equal(r.ok, false);
  assert.equal(!r.ok && r.status, 428);
});

test("texto modificado después de validar: 409", () => {
  const v = firmarValidacion(TEXTO, "Ana Legal");
  const r = verificarValidacion(TEXTO + " cláusula nueva", v);
  assert.equal(!r.ok && r.status, 409);
});

test("revisor, fecha o firma alterados: 403", () => {
  const v = firmarValidacion(TEXTO, "Ana Legal");
  const conObs = firmarValidacion(TEXTO, "Ana Legal", "Legal confirmó que la fuente no trae: exclusiones");
  assert.deepEqual(verificarValidacion(TEXTO, conObs), { ok: true });
  for (const alterada of [
    { ...v, revisor: "Otro" },
    { ...v, fecha: "2020-01-01T00:00:00.000Z" },
    { ...v, firma: "00".repeat(32) },
    { ...conObs, observacion: "" }, // borrar la constancia de faltantes invalida la firma
  ]) {
    const r = verificarValidacion(TEXTO, alterada);
    assert.equal(!r.ok && r.status, 403);
  }
});
