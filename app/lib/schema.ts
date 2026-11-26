import { z } from "zod";

export const SECCIONES = [
  "cubre",
  "no_cubre",
  "montos",
  "como_reclamar",
  "plazos",
  "pagos_y_cancelacion",
  "contactos",
  "glosario",
] as const;

export type Seccion = (typeof SECCIONES)[number];

export const SECCION_TITULO: Record<Seccion, { titulo: string; /** nombre del ícono SVG (components/Icon) */ icono: string }> = {
  cubre: { titulo: "Qué te cubre", icono: "checkCircle" },
  no_cubre: { titulo: "Qué NO te cubre", icono: "ban" },
  montos: { titulo: "Cuánto te cubre (límites y deducibles)", icono: "coins" },
  como_reclamar: { titulo: "Qué hacer si te pasa algo", icono: "compass" },
  plazos: { titulo: "Plazos que no debes olvidar", icono: "clock" },
  pagos_y_cancelacion: { titulo: "Pagos, arrepentimiento y cancelación", icono: "receipt" },
  contactos: { titulo: "A quién llamar", icono: "phone" },
  glosario: { titulo: "Palabras que conviene entender", icono: "book" },
};

export const ItemSchema = z.object({
  seccion: z.enum(SECCIONES),
  titulo: z.string(),
  texto_claro: z.string(),
  cita_literal: z.string(),
  referencia: z.string(),
  importancia: z.enum(["alta", "media", "baja"]),
});

export const ResumenSchema = z.object({
  producto: z.object({
    nombre: z.string(),
    aseguradora: z.string(),
    socio_comercial: z.string(),
    numero_poliza: z.string(),
    vigencia: z.string(),
    prima: z.string(),
  }),
  en_una_frase: z.string(),
  items: z.array(ItemSchema),
  notas_para_legal: z.array(z.string()),
});

export type Item = z.infer<typeof ItemSchema>;
export type Resumen = z.infer<typeof ResumenSchema>;

/** JSON Schema para structured outputs (sin keywords no soportadas). */
export const RESUMEN_JSON_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["producto", "en_una_frase", "items", "notas_para_legal"],
  properties: {
    producto: {
      type: "object",
      additionalProperties: false,
      required: ["nombre", "aseguradora", "socio_comercial", "numero_poliza", "vigencia", "prima"],
      properties: {
        nombre: { type: "string", description: "Nombre comercial del seguro" },
        aseguradora: { type: "string" },
        socio_comercial: { type: "string", description: "Canal/socio que lo vende; 'No indicado' si no aparece" },
        numero_poliza: { type: "string", description: "'No indicado' si no aparece" },
        vigencia: { type: "string" },
        prima: { type: "string", description: "Costo y forma de pago, cifras literales" },
      },
    },
    en_una_frase: { type: "string", description: "Para qué sirve este seguro, en una frase de máx. 25 palabras" },
    items: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["seccion", "titulo", "texto_claro", "cita_literal", "referencia", "importancia"],
        properties: {
          seccion: { type: "string", enum: [...SECCIONES] },
          titulo: { type: "string", description: "Título corto, máx. 8 palabras" },
          texto_claro: { type: "string", description: "Explicación en lenguaje claro, máx. 2 frases" },
          cita_literal: {
            type: "string",
            description: "Fragmento COPIADO EXACTO, carácter por carácter y contiguo, del texto de la póliza que respalda el texto_claro",
          },
          referencia: { type: "string", description: "Artículo/cláusula/numeral de donde sale la cita, p. ej. 'Art. 6, num. 6.2'" },
          importancia: { type: "string", enum: ["alta", "media", "baja"] },
        },
      },
    },
    notas_para_legal: {
      type: "array",
      items: { type: "string" },
      description: "Ambigüedades, contradicciones o puntos donde simplificar podría perder precisión",
    },
  },
} as const;
