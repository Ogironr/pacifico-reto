// Paso 3 · Guía de tono de Marketing. Se aprueba una vez y la heredan todos los documentos.
// El servidor solo acepta guías de esta lista (por id): desde el navegador no se puede
// inyectar texto libre en las instrucciones del modelo.

import type { Tono } from "./prompt.ts";

export interface Guia {
  id: string;
  nombre: string;
  trato: Tono;
  reglas: string[];
  aprobadaPor: string;
}

export const GUIAS: Guia[] = [
  {
    id: "cercana",
    nombre: "Cercana",
    trato: "tu",
    reglas: [
      "Habla de «tu celular», «tu tarjeta» o «tu viaje», nunca de «el bien asegurado».",
      "Empieza cada ítem por lo que la persona recibe o lo que debe hacer.",
      "Usa verbos de acción: «avisa», «presenta», «llama».",
      "Sin signos de exclamación ni promesas comerciales.",
    ],
    aprobadaPor: "Marketing · guía demo v1",
  },
  {
    id: "formal",
    nombre: "Formal",
    trato: "usted",
    reglas: [
      "Trato de usted en todo el documento.",
      "Frases completas y sobrias, sin coloquialismos.",
      "Empieza cada ítem por la acción que debe tomar el cliente.",
      "Sin signos de exclamación ni promesas comerciales.",
    ],
    aprobadaPor: "Marketing · guía demo v1",
  },
];

export function guiaPorId(id: string | undefined): Guia {
  return GUIAS.find((g) => g.id === id) ?? GUIAS[0];
}
