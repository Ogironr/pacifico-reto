import { createHash } from "node:crypto";
import { clasificarDocumento, detectarTensiones } from "@/lib/curate";
import { anonimizar } from "@/lib/anonimizar";
import { detectarObservaciones } from "@/lib/observaciones";
import { MAX_CHARS } from "@/lib/guard";
import { aMarkdown } from "@/lib/markdown";

export const runtime = "nodejs";

// Curación de la fuente: determinística, sin IA y sin enviar nada a ningún proveedor.
// Devuelve el texto ya anonimizado: es el único que debe seguir en el pipeline.
export async function POST(req: Request) {
  let body: { text?: string };
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Solicitud inválida." }, { status: 400 });
  }
  const original = (body.text ?? "").trim();
  if (original.length < 500) return Response.json({ error: "El texto es muy corto para ser una póliza." }, { status: 400 });
  if (original.length > MAX_CHARS) return Response.json({ error: "El texto supera el límite permitido." }, { status: 413 });

  const anon = anonimizar(original);
  const text = aMarkdown(anon.texto).trimEnd();
  return Response.json({
    clasificacion: clasificarDocumento(text),
    tensiones: detectarTensiones(text),
    observaciones: detectarObservaciones(text),
    anonimizacion: { total: anon.total, reemplazos: anon.reemplazos },
    texto: text,
    huella: createHash("sha256").update(text).digest("hex"),
  });
}
