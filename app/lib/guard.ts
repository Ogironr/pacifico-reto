export const MAX_CHARS = 150_000;

// Límite simple por IP en memoria (best effort por instancia) para que la URL
// pública no se convierta en un consumo abierto de la llave de API.
const hits = new Map<string, number[]>();
const WINDOW_MS = 10 * 60 * 1000;
const MAX_PER_WINDOW = Number(process.env.RATE_LIMIT ?? 8);

export function checkAccess(req: Request): Response | null {
  const code = process.env.ACCESS_CODE;
  if (code && req.headers.get("x-access-code") !== code) {
    return Response.json({ error: "Código de acceso inválido.", needCode: true }, { status: 401 });
  }
  const ip = (req.headers.get("x-forwarded-for") ?? "local").split(",")[0].trim();
  const now = Date.now();
  const list = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  if (list.length >= MAX_PER_WINDOW) {
    return Response.json({ error: "Demasiadas solicitudes. Espera unos minutos." }, { status: 429 });
  }
  list.push(now);
  hits.set(ip, list);
  return null;
}
