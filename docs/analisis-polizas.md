# Análisis de las pólizas públicas

Fecha: 25-nov-2026. Fuente: los 3 PDF en `docs/polizas/`. Esa carpeta no se publica en el repositorio, porque uno de los PDF trae datos personales.

Extracción: `node scripts/inspect-pdf.mjs ../docs/polizas <salida>` desde `app/`. Los 3 PDF tienen texto extraíble, así que no hace falta OCR.

## Resumen

| Documento | Páginas | Palabras | Qué es en realidad | Riesgo si la IA lo resume tal cual |
|---|---|---|---|---|
| `POLIZA CELU SEGURO.pdf` | 17 | ~7.450 | **Paquete contractual completo**: carta de bienvenida, resumen, condiciones generales, condiciones particulares, solicitud y certificado | **Trae datos personales** (nombre del asegurado en la carta y n.° de póliza). Viajarían al modelo |
| `poliza completa VIAJERO_SEGURO para Landing.pdf` | 13 | ~5.000 | **Solo el condicionado** (generales y particulares de la cobertura de cancelación de viaje), versión «para landing» | No se puede asegurar que sea la versión vigente |
| `proteccion-de-tarjeta-coberturas.pdf` | 4 | ~1.040 | **Ficha comercial, no la póliza**. Dice: «Aplican restricciones. Priman los términos y condiciones establecidos en la póliza de seguros» | Se resumiría material de marketing como si fuera el contrato |

## Tensión detectada en la ficha de tarjeta

- **Beneficio:** «Cobertura ante uso indebido de las tarjetas por fraude, incluyendo el "cambiazo"».
- **Exclusión:** «Fraude o estafa de cualquier tipo, como el uso no autorizado que se haga del número de las tarjetas de crédito a través de Internet».

Se presenta como una **tensión a revisar por Legal**, no como un error de la aseguradora. Es justo el tipo de inconsistencia entre material comercial y contrato que debería llegar a Cumplimiento.

## Conclusiones para el diseño

1. Los documentos de entrada son heterogéneos: un paquete contractual, un condicionado suelto y material comercial. **Sin curación, la IA resume rápido el documento equivocado.**
2. Hace falta **clasificar el tipo de documento** y rechazar el material comercial (candado 1).
3. Hace falta **anonimizar antes de llamar al modelo** (candado 2, Ley 29733).
4. Hace falta que **Legal valide la fuente vigente** antes de generar (candado 3).
5. Hace falta **revisar que estén las secciones mínimas**: exclusiones, procedimiento de siniestro, etc. (candado 4).
6. El correo del reto dice que la SBS publica los condicionados completos. Conviene descargar de ahí el condicionado oficial de Protección de Tarjeta para contrastarlo con la ficha comercial.
