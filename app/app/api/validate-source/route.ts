import { clasificarDocumento, checklistSecciones } from "@/lib/curate";
import { anonimizar } from "@/lib/anonimizar";
import { firmarValidacion } from "@/lib/validacion";
import { MAX_CHARS } from "@/lib/guard";
import { aMarkdown } from "@/lib/markdown";
import { detectarObservaciones, faltantes, construirAnexo, separarAnexo, type Resoluciones } from "@/lib/observaciones";

export const runtime = "nodejs";

// Paso 2 · Certificación de Legal (sin IA).
// - Candado 3: Legal firma la fuente vigente (registro HMAC con la huella del texto).
// - Candado 4: si faltan secciones críticas, Legal debe confirmarlo y queda en la constancia.
// - Observaciones: cada ambigüedad (Legal) y cada dato faltante (socio) debe estar resuelto;
//   las respuestas se agregan como «Anexo de curación» dentro del texto que se firma.
export async function POST(req: Request) {
  let body: { text?: string; revisor?: string; confirmaFaltantes?: boolean; resoluciones?: Resoluciones };
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Solicitud inválida." }, { status: 400 });
  }
  const revisor = (body.revisor ?? "").trim().slice(0, 80);
  if (revisor.length < 3) return Response.json({ error: "Indica el nombre del revisor de Legal." }, { status: 400 });

  // Si el texto ya traía un anexo (se vuelve a certificar), se reemplaza por uno nuevo.
  // Curación a Markdown: lo que Legal certifica es el documento limpio (sin índice ni maquetación).
  const base = aMarkdown(separarAnexo(anonimizar((body.text ?? "").trim()).texto).base).trimEnd();
  if (base.length < 500) return Response.json({ error: "El texto es muy corto para ser una póliza." }, { status: 400 });
  if (base.length > MAX_CHARS) return Response.json({ error: "El texto supera el límite permitido." }, { status: 413 });

  const clasif = clasificarDocumento(base);
  if (clasif.bloquea) {
    return Response.json({ error: `No se puede validar: ${clasif.etiqueta}. ${clasif.razon}` }, { status: 422 });
  }
  const checklist = checklistSecciones(base);
  if (checklist.faltanCriticas.length > 0 && body.confirmaFaltantes !== true) {
    return Response.json(
      {
        error: `Faltan secciones críticas: ${checklist.faltanCriticas.join(", ")}. Legal debe confirmar que la póliza no las trae antes de validar.`,
        checklist,
        requiereConfirmacion: true,
      },
      { status: 422 },
    );
  }

  const observaciones = detectarObservaciones(base);
  const pendientes = faltantes(observaciones, body.resoluciones);
  if (pendientes.length > 0) {
    return Response.json(
      {
        error: `Faltan ${pendientes.length} observaciones por resolver: ${pendientes.map((o) => o.titulo).join("; ")}.`,
        observaciones,
        pendientes: pendientes.map((o) => o.id),
      },
      { status: 422 },
    );
  }

  const texto = observaciones.length > 0 ? `${base}\n\n${construirAnexo(observaciones, body.resoluciones!, revisor)}` : base;
  const notas: string[] = [];
  if (checklist.faltanCriticas.length > 0) notas.push(`Legal confirmó que la fuente no trae: ${checklist.faltanCriticas.join(", ")}`);
  if (observaciones.length > 0) {
    const socio = observaciones.filter((o) => o.responsable === "Socio").length;
    notas.push(`${observaciones.length} observaciones resueltas (${observaciones.length - socio} de Legal, ${socio} con datos del socio)`);
  }
  return Response.json({ validacion: firmarValidacion(texto, revisor, notas.join(". ")), texto, checklist, observaciones });
}
