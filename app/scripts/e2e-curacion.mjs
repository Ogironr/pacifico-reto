// Prueba de punta a punta de la curación contra la app corriendo (Docker o dev).
// Uso: node scripts/e2e-curacion.mjs [carpeta-con-pdfs]
// NO llama al modelo: usa /api/curate (sin IA) y, solo para documentos que deben
// bloquearse, verifica que /api/simplify responda 422 antes de tocar al proveedor.
import { readFileSync, readdirSync } from "node:fs";

const base = process.env.BASE_URL ?? "http://localhost:3000";
const dir = process.argv[2] ?? "../docs/polizas";
let fallas = 0;

for (const f of readdirSync(dir).filter((x) => x.toLowerCase().endsWith(".pdf"))) {
  const fd = new FormData();
  fd.append("file", new Blob([readFileSync(`${dir}/${f}`)], { type: "application/pdf" }), f);
  const ex = await (await fetch(`${base}/api/extract`, { method: "POST", body: fd })).json();
  if (ex.error) {
    console.log(`${f}: error al extraer: ${ex.error}`);
    fallas++;
    continue;
  }
  const cur = await (
    await fetch(`${base}/api/curate`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text: ex.text }) })
  ).json();
  const c = cur.clasificacion;
  let linea = `${f}\n  ${ex.pages} págs · ${c.etiqueta} · ${c.bloquea ? "BLOQUEADO" : "pasa"} · huella ${cur.huella.slice(0, 12)}…`;
  if (cur.tensiones.length) linea += `\n  tensiones: ${cur.tensiones.map((t) => t.tema).join(", ")}`;
  linea += `\n  datos personales reemplazados: ${cur.anonimizacion.total} ${JSON.stringify(cur.anonimizacion.reemplazos)}`;
  // Candado 2: el nombre del saludo de la carta (si existe) no debe quedar en el texto curado.
  const nombre = /Se[ñn]or\(a\)\.-\s*\n?\s*([^\n]+?)\s*(?:\n|Póliza)/.exec(ex.text)?.[1]?.trim();
  if (nombre) {
    const filtra = cur.texto.includes(nombre);
    linea += `\n  nombre del asegurado en el texto curado: ${filtra ? "PRESENTE (¡falla!)" : "ausente ✓"}`;
    if (filtra) fallas++;
  }
  if (!c.bloquea) {
    // Candado 3 (sin llamar al modelo): sin validación → 428; texto alterado → 409; firma falsa → 403.
    const post = (url, b) => fetch(`${base}${url}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(b) });
    const sinVal = await post("/api/simplify", { text: cur.texto });
    // Paso 2: sin resolver las observaciones no se certifica (422); con respuestas, sí.
    const sinResolver = await post("/api/validate-source", { text: ex.text, revisor: "Prueba e2e" });
    const resoluciones = Object.fromEntries(cur.observaciones.map((o) => [o.id, o.demo]));
    const val = await (await post("/api/validate-source", { text: ex.text, revisor: "Prueba e2e", resoluciones })).json();
    const okObs = cur.observaciones.length === 0 ? sinResolver.status === 200 : sinResolver.status === 422 && /ANEXO DE CURACIÓN/.test(val.texto ?? "");
    linea += `
  observaciones: ${cur.observaciones.length} (${cur.observaciones.map((o) => o.id).join(", ")}) · sin resolver → ${sinResolver.status} · con anexo firmado ${okObs ? "✓" : "(¡falla!)"}`;
    if (!okObs) fallas++;
    const alterado = await post("/api/simplify", { text: val.texto + "\nCLÁUSULA AÑADIDA DESPUÉS DE VALIDAR.", validacion: val.validacion });
    const falsa = await post("/api/simplify", { text: val.texto, validacion: { ...val.validacion, revisor: "Otra persona" } });
    const ok = sinVal.status === 428 && alterado.status === 409 && falsa.status === 403 && val.validacion?.huella;
    linea += `\n  candado 3: sin validar → ${sinVal.status} · texto alterado → ${alterado.status} · firma falsa → ${falsa.status} ${ok ? "✓" : "(¡falla!)"}`;
    if (!ok) fallas++;
  }
  if (c.bloquea) {
    const res = await fetch(`${base}/api/simplify`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text: ex.text, tono: "tu" }) });
    linea += `\n  /api/simplify → HTTP ${res.status} ${res.status === 422 ? "(bloqueado en el servidor, sin llamar al modelo)" : "(¡debería ser 422!)"}`;
    if (res.status !== 422) fallas++;
  }
  console.log(linea);
}
// Candado 4 con una póliza sintética sin exclusiones ni procedimiento de siniestro.
{
  const sintetica = ("CONDICIONES GENERALES\nCONDICIONES PARTICULARES\nCAPÍTULO I: COBERTURAS\nSe cubre el robo con violencia del equipo asegurado. La prima se paga mensualmente. Defensoría del Asegurado.\n").repeat(8);
  const post = (b) => fetch(`${base}/api/validate-source`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(b) });
  const sin = await post({ text: sintetica, revisor: "Prueba e2e" });
  const con = await post({ text: sintetica, revisor: "Prueba e2e", confirmaFaltantes: true });
  const jc = await con.json();
  const ok = sin.status === 422 && con.status === 200 && /exclusiones/.test(jc.validacion?.observacion ?? "");
  console.log(`póliza sintética sin exclusiones ni siniestro\n  candado 4: sin confirmar → ${sin.status} · confirmado por Legal → ${con.status} · constancia firmada: «${jc.validacion?.observacion}» ${ok ? "✓" : "(¡falla!)"}`);
  if (!ok) fallas++;
}
process.exit(fallas ? 1 : 0);
