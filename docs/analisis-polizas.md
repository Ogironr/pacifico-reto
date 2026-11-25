# Análisis de las pólizas públicas

Fecha: 25-nov-2026. Fuente: los PDF en `docs/polizas/`. Esa carpeta no se publica en el repositorio, porque uno de los PDF trae datos personales.

Extracción: `node scripts/inspect-pdf.mjs ../docs/polizas <salida>` desde `app/`. Todos los PDF tienen texto extraíble, así que no hace falta OCR.

## Las tres pólizas que usa la solución

| Documento | Páginas | Palabras | Qué es en realidad | Riesgo si la IA lo resume tal cual |
|---|---|---|---|---|
| `POLIZA CELU SEGURO.pdf` | 17 | ~7.450 | **Paquete contractual completo**: carta de bienvenida, resumen, condiciones generales, condiciones particulares, solicitud y certificado | **Trae datos personales** (nombre del asegurado en la carta y n.° de póliza). Viajarían al modelo |
| `poliza completa VIAJERO_SEGURO para Landing.pdf` | 13 | ~5.000 | **Condicionado «para landing»**: generales y particulares de la cobertura de cancelación de viaje, en una versión para la web del canal | No se puede asegurar que sea la versión vigente |
| `Condiciones Generales de Protección de tarjeta Plus.pdf` | 18 | ~8.460 | **Solo condiciones generales**: índice, 3 capítulos (coberturas; solicitud de cobertura en caso de siniestro; estipulaciones legales) y artículos numerados. Remite a las «Condiciones Particulares y/o Certificado» | **No trae montos**: la suma asegurada y la prima están en las condiciones particulares de cada asegurado o socio |

Para la tarjeta, la fuente es el condicionado (`Condiciones Generales de Protección de tarjeta Plus.pdf`), por decisión de Omar del 25-nov. La ficha comercial es un resumen del producto, no la póliza.

## Documento descartado como fuente: la ficha comercial

| Documento | Páginas | Palabras | Qué es | Qué hace la curación |
|---|---|---|---|---|
| `proteccion-de-tarjeta-coberturas.pdf` | 4 | ~1.040 | **Ficha comercial (resumen de marketing), no la póliza**. Dice: «Aplican restricciones. Priman los términos y condiciones establecidos en la póliza de seguros» | El control 1 la rechaza con esa frase citada. Se conserva solo como ejemplo de rechazo en la demo |

## Tensión detectada en la ficha comercial (documento descartado)

- **Beneficio:** «Cobertura ante uso indebido de las tarjetas por fraude, incluyendo el "cambiazo"».
- **Exclusión:** «Fraude o estafa de cualquier tipo, como el uso no autorizado que se haga del número de las tarjetas de crédito a través de Internet».

Se presenta como una **tensión a revisar por Legal**, no como un error de la aseguradora. Es justo el tipo de inconsistencia entre material comercial y contrato que debería llegar a Cumplimiento.

## Conclusiones para el diseño

1. Los documentos de entrada son heterogéneos: un paquete contractual con datos personales, un condicionado para la web de un canal y unas condiciones generales sin montos (que dependen de las particulares de cada socio). Además circula material comercial que no es la póliza. **Sin curación, la IA resume rápido el documento equivocado.**
2. Hace falta **clasificar el tipo de documento** y rechazar el material comercial (control de tipo de documento).
3. Hace falta **anonimizar antes de llamar al modelo** (control de datos personales, Ley 29733).
4. Hace falta que **Legal valide la fuente vigente** antes de generar (firma de Legal sobre la fuente).
5. Hace falta **revisar que estén las secciones mínimas**: exclusiones, procedimiento de siniestro, etc. (control de secciones mínimas).
6. Las condiciones generales sin montos (Tarjeta Plus) muestran que lo que cambia por socio vive en otro documento: la solución debe separar la cláusula común de las condiciones particulares de cada socio.
7. Hecho: se descargó el condicionado oficial de Protección de Tarjeta Plus y reemplazó a la ficha comercial como fuente.

## Señales de claridad y ambigüedad (medidas sin IA)

Medidas sobre el texto ya curado y anonimizado de las tres pólizas. Para reproducirlas, desde `app/`: `node --experimental-strip-types scripts/analisis-claridad.ts`.

| Señal | Celu | Viajero | Tarjeta Plus | Por qué importa |
|---|---|---|---|---|
| Apariciones de «y/o» | 59 | 18 | 90 | Simplificarlo como «y» o como «o» cambia la cobertura. Su lectura la debe fijar Legal |
| Menciones de «numeral» o «artículo N» (incluye títulos; el prototipo solo cuenta frases que remiten: 3 · 2 · 3) | 24 | 19 | 52 | Si el resumen se apoya en un artículo que no cita, pierde el sentido |
| Remisiones a otros documentos (particulares, certificado, cláusulas adicionales, anexos) | 25 | 52 | 77 | El dato (monto, prima, vigencia) no está en el documento: hay que pedirlo o decir dónde está |
| Oraciones de más de 40 palabras | 29 % | 18 % | 32 % | Son las que más cuesta entender; se priorizan al simplificar |
| Promedio de palabras por oración | 34,8 | 25,1 | 34,9 | Referencia de legibilidad |
| Términos distintos en MAYÚSCULAS (definidos o enfatizados) | 105 | 58 | 141 | Candidatos al glosario |
| «Página N de M» intercalado | 17 | 13 | 0 | Rompe la cita literal si no se limpia |
| Plazos en blanco («XX horas», «XX días») | 0 | 0 | 10 | El número lo fija cada socio en las condiciones particulares |
| Montos (S/ o US$) en el texto | 6 | 1 | 0 | Tarjeta Plus no trae montos: dependen de las particulares |
| INFLESZ de la póliza | 42 | 43 | 41 | «Algo difícil» en los tres casos |

Validaciones de curación que se derivan de estas señales (detalle y estado en la lámina 3 de la presentación):

- **En el prototipo:** limpieza de la maquetación al validar; legibilidad medida antes y después; glosario con cita.
- **En el prototipo (25-nov):** observaciones sin IA para Legal («y/o», remisiones, tensiones) y para el socio (plazos «XX», montos, entidad y canal). Se resuelven y se firman como «anexo de curación».
- **Pendiente:** cobro y cancelación en el canal del socio; índice de cláusulas con ID.
