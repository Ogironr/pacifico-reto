// Paso 5 · Plantillas de socio aprobadas por Diseño (una vez por socio).
// Socios FICTICIOS: no representan a ninguna empresa real.

export interface Plantilla {
  id: string;
  socio: string;
  color: string;
  /** familia tipográfica del documento */
  fuente: string;
  /** radio de las esquinas, en px */
  radio: number;
  /** cabecera de color sólido o clara con filete de marca */
  cabecera: "solida" | "clara";
  aprobadaPor: string;
}

const SANS = 'system-ui,-apple-system,"Segoe UI",Roboto,sans-serif';
const SERIF = 'Georgia,"Times New Roman",serif';

export const PLANTILLAS: Plantilla[] = [
  { id: "tienda", socio: "Tienda de celulares (demo)", color: "#0080AA", fuente: SANS, radio: 16, cabecera: "solida", aprobadaPor: "Diseño · plantilla demo v1" },
  { id: "aerolinea", socio: "Aerolínea (demo)", color: "#0F3D3E", fuente: SERIF, radio: 4, cabecera: "clara", aprobadaPor: "Diseño · plantilla demo v1" },
  { id: "banco", socio: "Banco (demo)", color: "#2B4C7E", fuente: SANS, radio: 10, cabecera: "solida", aprobadaPor: "Diseño · plantilla demo v1" },
];

export function plantillaPorId(id: string | undefined): Plantilla | undefined {
  return PLANTILLAS.find((p) => p.id === id);
}
