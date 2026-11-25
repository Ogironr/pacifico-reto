// Capa de proveedor: la app es agnóstica al modelo. El rigor legal lo da el
// validador determinístico, no el proveedor. Se elige con LLM_PROVIDER.
import Anthropic from "@anthropic-ai/sdk";
import OpenAI, { AzureOpenAI } from "openai";

export type Provider = "azure-openai" | "openai" | "anthropic";

export interface LlmResult {
  raw: string;
  modelo: string;
  tokens_entrada: number;
  tokens_salida: number;
}

export class LlmError extends Error {}

export function provider(): Provider {
  const p = process.env.LLM_PROVIDER;
  if (p === "azure-openai" || p === "openai" || p === "anthropic") return p;
  if (process.env.AZURE_OPENAI_API_KEY) return "azure-openai";
  if (process.env.OPENAI_API_KEY) return "openai";
  return "anthropic";
}

export function isConfigured(): boolean {
  switch (provider()) {
    case "azure-openai":
      return !!(process.env.AZURE_OPENAI_API_KEY && process.env.AZURE_OPENAI_ENDPOINT && process.env.AZURE_OPENAI_DEPLOYMENT);
    case "openai":
      return !!process.env.OPENAI_API_KEY;
    case "anthropic":
      return !!process.env.ANTHROPIC_API_KEY;
  }
}

export function modelLabel(): string {
  switch (provider()) {
    case "azure-openai":
      return `Azure OpenAI · ${process.env.AZURE_OPENAI_DEPLOYMENT || "?"}`;
    case "openai":
      return `OpenAI · ${process.env.OPENAI_MODEL || "gpt-4.1"}`;
    case "anthropic":
      return `Anthropic · ${process.env.CLAUDE_MODEL || "claude-opus-5-5"}`;
  }
}

interface Args {
  system: string;
  user: string;
  schema: Record<string, unknown>;
  onDelta: (chars: number) => void;
  /** se dispara si el cliente se desconecta: cancela la llamada al modelo */
  signal?: AbortSignal;
}

export async function generateJson(a: Args): Promise<LlmResult> {
  const run = () => (provider() === "anthropic" ? viaAnthropic(a) : viaOpenAI(a));
  try {
    return await run();
  } catch (err) {
    // Un reintento ante cortes de red a mitad del stream (p. ej. ECONNRESET).
    // Los errores de negocio (LlmError: rechazo, longitud, auth) y las cancelaciones no se reintentan.
    if (err instanceof LlmError || a.signal?.aborted) throw err;
    console.warn("Reintentando tras error de conexión:", (err as Error).message);
    a.onDelta(0);
    return await run();
  }
}

async function viaOpenAI({ system, user, schema, onDelta, signal }: Args): Promise<LlmResult> {
  const azure = provider() === "azure-openai";
  const client = azure
    ? new AzureOpenAI({
        endpoint: process.env.AZURE_OPENAI_ENDPOINT,
        apiKey: process.env.AZURE_OPENAI_API_KEY,
        apiVersion: process.env.AZURE_OPENAI_API_VERSION || "2024-12-01-preview",
        deployment: process.env.AZURE_OPENAI_DEPLOYMENT,
      })
    : new OpenAI();
  const model = azure ? process.env.AZURE_OPENAI_DEPLOYMENT! : (process.env.OPENAI_MODEL || "gpt-4.1");

  try {
    const stream = await client.chat.completions.create({
      model,
      stream: true,
      stream_options: { include_usage: true },
      temperature: 0,
      max_completion_tokens: 16000,
      response_format: { type: "json_schema", json_schema: { name: "resumen_claro", strict: true, schema } },
      messages: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
    }, { signal });

    let raw = "";
    let refusal = "";
    let finish: string | null = null;
    let usage = { prompt_tokens: 0, completion_tokens: 0 };
    let served = model;
    for await (const chunk of stream) {
      if (chunk.model) served = chunk.model;
      if (chunk.usage) usage = chunk.usage;
      const c = chunk.choices[0];
      if (!c) continue;
      if (c.delta?.content) {
        raw += c.delta.content;
        onDelta(raw.length);
      }
      if (c.delta?.refusal) refusal += c.delta.refusal;
      if (c.finish_reason) finish = c.finish_reason;
    }
    if (refusal) throw new LlmError("El modelo declinó procesar este documento.");
    if (finish === "content_filter") throw new LlmError("El filtro de contenido del proveedor bloqueó la respuesta.");
    if (finish === "length") throw new LlmError("La respuesta quedó incompleta por longitud. Intenta con un documento más corto.");
    return { raw, modelo: `${azure ? "Azure OpenAI" : "OpenAI"} · ${served}`, tokens_entrada: usage.prompt_tokens, tokens_salida: usage.completion_tokens };
  } catch (err) {
    if (err instanceof LlmError) throw err;
    if (err instanceof OpenAI.RateLimitError) throw new LlmError("Límite de uso del proveedor alcanzado; intenta en un minuto.");
    if (err instanceof OpenAI.AuthenticationError) throw new LlmError("La llave de API del servidor no es válida.");
    if (err instanceof OpenAI.NotFoundError) throw new LlmError("No se encontró el deployment/modelo configurado.");
    if (err instanceof OpenAI.APIError) throw new LlmError(`Error del proveedor (${err.status ?? "red"}): ${err.message}`);
    throw err;
  }
}

async function viaAnthropic({ system, user, schema, onDelta, signal }: Args): Promise<LlmResult> {
  const client = new Anthropic();
  try {
    const s = client.beta.messages.stream({
      model: process.env.CLAUDE_MODEL || "claude-opus-5-5",
      max_tokens: 32000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      thinking: { type: "adaptive" },
      output_config: { effort: "low", format: { type: "json_schema", schema } },
      system,
      messages: [{ role: "user", content: user }],
    }, { signal });
    let chars = 0;
    s.on("text", (d) => {
      chars += d.length;
      onDelta(chars);
    });
    const msg = await s.finalMessage();
    if (msg.stop_reason === "refusal") throw new LlmError("El modelo declinó procesar este documento.");
    if (msg.stop_reason === "max_tokens") throw new LlmError("La respuesta quedó incompleta por longitud. Intenta con un documento más corto.");
    const raw = msg.content.map((b) => (b.type === "text" ? b.text : "")).join("");
    return { raw, modelo: `Anthropic · ${msg.model}`, tokens_entrada: msg.usage.input_tokens, tokens_salida: msg.usage.output_tokens };
  } catch (err) {
    if (err instanceof LlmError) throw err;
    if (err instanceof Anthropic.RateLimitError) throw new LlmError("Límite de uso del proveedor alcanzado; intenta en un minuto.");
    if (err instanceof Anthropic.AuthenticationError) throw new LlmError("La llave de API del servidor no es válida.");
    if (err instanceof Anthropic.APIError) throw new LlmError(`Error del proveedor (${err.status ?? "red"}).`);
    throw err;
  }
}
