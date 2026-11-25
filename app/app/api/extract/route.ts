import { extractText, getDocumentProxy } from "unpdf";
import { MAX_CHARS } from "@/lib/guard";

export const runtime = "nodejs";
export const maxDuration = 60;

const MAX_BYTES = 4 * 1024 * 1024; // límite del cuerpo en Vercel ~4.5 MB

export async function POST(req: Request) {
  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return Response.json({ error: "Adjunta un archivo PDF." }, { status: 400 });
  if (file.size > MAX_BYTES) return Response.json({ error: "El PDF supera 4 MB. Usa la opción pegar texto." }, { status: 413 });
  if (file.type && file.type !== "application/pdf") return Response.json({ error: "Solo se aceptan archivos PDF." }, { status: 415 });

  try {
    const pdf = await getDocumentProxy(new Uint8Array(await file.arrayBuffer()));
    const { totalPages, text } = await extractText(pdf, { mergePages: false });
    const joined = (text as string[]).join("\n\n").replace(/[ \t]+\n/g, "\n").trim();
    if (joined.replace(/\s/g, "").length < 300) {
      return Response.json(
        { error: "No se pudo extraer texto (¿PDF escaneado?). Usa la opción pegar texto." },
        { status: 422 },
      );
    }
    return Response.json({ text: joined.slice(0, MAX_CHARS), pages: totalPages, truncated: joined.length > MAX_CHARS });
  } catch (e) {
    console.error(e);
    return Response.json({ error: "No se pudo leer el PDF. Usa la opción pegar texto." }, { status: 422 });
  }
}
