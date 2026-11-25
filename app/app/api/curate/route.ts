import { createHash } from "node:crypto";
import { clasificarDocumento, detectarTensiones } from "@/lib/curate";
import { MAX_CHARS } from "@/lib/guard";

export const runtime = "nodejs";

// Curación de la fuente: determinística, sin IA y sin enviar nada a ningún proveedor.
export async function POST(req: Request) {
  let body: { text?: string };
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Solicitud inválida." }, { status: 400 });
  }
  const text = (body.text ?? "").trim();
  if (text.length < 500) return Response.json({ error: "El texto es muy corto para ser una póliza." }, { status: 400 });
  if (text.length > MAX_CHARS) return Response.json({ error: "El texto supera el límite permitido." }, { status: 413 });

  return Response.json({
    clasificacion: clasificarDocumento(text),
    tensiones: detectarTensiones(text),
    huella: createHash("sha256").update(text).digest("hex"),
  });
}
