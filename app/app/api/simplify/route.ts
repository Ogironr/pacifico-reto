import { RESUMEN_JSON_SCHEMA, ResumenSchema } from "@/lib/schema";
import { systemPrompt, userPrompt, PROMPT_VERSION, type Tono } from "@/lib/prompt";
import { checkAccess, MAX_CHARS } from "@/lib/guard";
import { generateJson, isConfigured, LlmError } from "@/lib/llm";
import { clasificarDocumento } from "@/lib/curate";
import { anonimizar } from "@/lib/anonimizar";
import { verificarValidacion, type ValidacionFuente } from "@/lib/validacion";
import { guiaPorId } from "@/lib/guia";

export const runtime = "nodejs";
export const maxDuration = 300;

export async function POST(req: Request) {
  const denied = checkAccess(req);
  if (denied) return denied;

  let body: { text?: string; tono?: Tono; guia?: string; validacion?: Partial<ValidacionFuente> };
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Solicitud inválida." }, { status: 400 });
  }
  // Candado 2 también en el servidor: los datos del asegurado se reemplazan antes de
  // cualquier llamada al modelo, aunque el cliente no lo haya hecho.
  const text = anonimizar((body.text ?? "").trim()).texto;
  // Paso 3: la guía de tono de Marketing se elige por id; su trato manda sobre "tono".
  const guia = body.guia ? guiaPorId(body.guia) : null;
  const tono: Tono = guia ? guia.trato : body.tono === "usted" ? "usted" : "tu";
  if (text.length < 500) {
    return Response.json({ error: "El texto es muy corto para ser una póliza (mínimo 500 caracteres)." }, { status: 400 });
  }
  if (text.length > MAX_CHARS) {
    return Response.json({ error: `El texto supera el límite de ${MAX_CHARS.toLocaleString("es-PE")} caracteres.` }, { status: 413 });
  }
  // Candado 1 también en el servidor: aunque alguien salte la interfaz, el material
  // comercial o un texto que no es póliza nunca llega al modelo.
  const clasif = clasificarDocumento(text);
  if (clasif.bloquea) {
    return Response.json({ error: `${clasif.etiqueta}: ${clasif.razon}`, bloqueado: true }, { status: 422 });
  }
  // Candado 3: solo se genera sobre una fuente que Legal validó, y con el texto exacto validado.
  const ver = verificarValidacion(text, body.validacion);
  if (!ver.ok) return Response.json({ error: ver.error, requiereValidacion: true }, { status: ver.status });
  const fuente = {
    revisor: body.validacion!.revisor!,
    fecha: body.validacion!.fecha!,
    huella: body.validacion!.huella!,
    observacion: body.validacion!.observacion ?? "",
  };
  if (!isConfigured()) {
    return Response.json({ error: "El servidor no tiene configurado el proveedor de IA." }, { status: 500 });
  }

  const encoder = new TextEncoder();
  const started = Date.now();

  // Si el cliente se desconecta, se cancela la llamada al modelo (no se gasta ni se
  // sigue enviando el documento a un proveedor que ya nadie va a leer).
  const abort = new AbortController();
  req.signal.addEventListener("abort", () => abort.abort());
  let closed = false;

  // Respuesta en NDJSON: eventos de progreso y luego el resultado.
  const stream = new ReadableStream({
    cancel() {
      closed = true;
      abort.abort();
    },
    async start(controller) {
      const send = (obj: unknown) => {
        if (closed) return;
        try {
          controller.enqueue(encoder.encode(JSON.stringify(obj) + "\n"));
        } catch {
          closed = true;
          abort.abort();
        }
      };
      try {
        let lastSent = 0;
        const r = await generateJson({
          signal: abort.signal,
          system: systemPrompt(tono, guia?.reglas),
          user: userPrompt(text),
          schema: RESUMEN_JSON_SCHEMA as unknown as Record<string, unknown>,
          onDelta: (chars) => {
            if (chars - lastSent > 400) {
              lastSent = chars;
              send({ type: "progress", chars });
            }
          },
        });
        let parsed;
        try {
          parsed = ResumenSchema.parse(JSON.parse(r.raw));
        } catch {
          send({ type: "error", error: "La respuesta del modelo no cumplió el formato esperado. Vuelve a intentarlo." });
          closed = true;
          try {
            controller.close();
          } catch {}
          return;
        }
        send({
          type: "result",
          resumen: parsed,
          meta: {
            modelo: r.modelo,
            prompt: PROMPT_VERSION,
            segundos: Math.round((Date.now() - started) / 1000),
            tokens_entrada: r.tokens_entrada,
            tokens_salida: r.tokens_salida,
            precalculado: false,
            fuente,
            guia: guia ? { id: guia.id, nombre: guia.nombre, aprobadaPor: guia.aprobadaPor } : undefined,
          },
        });
      } catch (err) {
        if (abort.signal.aborted) {
          console.warn("Generación cancelada: el cliente se desconectó.");
        } else {
          console.error(err);
          send({ type: "error", error: err instanceof LlmError ? err.message : "Error al generar el resumen." });
        }
      }
      if (!closed) {
        closed = true;
        try {
          controller.close();
        } catch {}
      }
    },
  });

  return new Response(stream, {
    headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store" },
  });
}
