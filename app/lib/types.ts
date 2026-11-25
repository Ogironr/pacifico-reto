import type { Item } from "./schema";
import type { ItemValidacion } from "./validate";

export interface ReviewItem extends Item {
  id: string;
  estado: "pendiente" | "descartado";
  editado: boolean;
  /** el revisor confirmó manualmente un ítem que el validador no pudo verificar */
  override: boolean;
  original: { texto_claro: string; cita_literal: string };
  /** cita tal como la propuso el modelo, si el sistema la ancló al texto exacto */
  citaModelo: string | null;
  v: ItemValidacion;
}

export interface Meta {
  modelo: string;
  prompt: string;
  segundos: number;
  tokens_entrada: number;
  tokens_salida: number;
  precalculado: boolean;
  /** candado 3: quién validó la fuente, cuándo y la huella del texto validado */
  fuente?: { revisor: string; fecha: string; huella: string; observacion?: string };
  /** paso 3: guía de tono de Marketing aplicada */
  guia?: { id: string; nombre: string; aprobadaPor: string };
}

export function isBlocking(i: ReviewItem): boolean {
  if (i.estado === "descartado" || i.override) return false;
  return i.v.cita !== "verificada" || i.v.cifrasSinRespaldo.length > 0;
}
