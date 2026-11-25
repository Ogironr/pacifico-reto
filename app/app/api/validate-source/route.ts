import { clasificarDocumento } from "@/lib/curate";
import { anonimizar } from "@/lib/anonimizar";
import { firmarValidacion } from "@/lib/validacion";
import { MAX_CHARS } from "@/lib/guard";

export const runtime = "nodejs";

// Candado 3: Legal valida la fuente curada. Sin IA. Devuelve el registro firmado
// y el texto exacto que quedó validado (ya anonimizado).
export async function POST(req: Request) {
  let body: { text?: string; revisor?: string };
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Solicitud inválida." }, { status: 400 });
  }
  const revisor = (body.revisor ?? "").trim().slice(0, 80);
  if (revisor.length < 3) return Response.json({ error: "Indica el nombre del revisor de Legal." }, { status: 400 });

  const texto = anonimizar((body.text ?? "").trim()).texto;
  if (texto.length < 500) return Response.json({ error: "El texto es muy corto para ser una póliza." }, { status: 400 });
  if (texto.length > MAX_CHARS) return Response.json({ error: "El texto supera el límite permitido." }, { status: 413 });

  const clasif = clasificarDocumento(texto);
  if (clasif.bloquea) {
    return Response.json({ error: `No se puede validar: ${clasif.etiqueta}. ${clasif.razon}` }, { status: 422 });
  }
  return Response.json({ validacion: firmarValidacion(texto, revisor), texto });
}
