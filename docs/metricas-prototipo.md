# Métricas del prototipo

Última medición: 26-nov-2026 (prueba en vivo por la interfaz). Todas las cifras de la presentación salen de aquí.

**Alcance:** se midieron **3 pólizas públicas** pasadas por el pipeline completo:
1. curación (tipo de documento, anonimización y checklist);
2. validación de la fuente;
3. generación y validador.

La ficha comercial de tarjeta no se mide: el candado 1 la rechaza, que es lo esperado.

## Cómo reproducirlas

Desde `app/`, con la app corriendo en Docker:

```bash
node --experimental-strip-types scripts/metrics.ts                     # métricas de los ejemplos publicados (public/samples)
node --experimental-strip-types scripts/corte.ts ../docs/polizas <salida> 3   # prueba de corte: 3 rondas por póliza (llama al modelo)
node --experimental-strip-types scripts/rescore.ts <salida>            # re-puntúa resultados ya generados, sin llamar al modelo
node --experimental-strip-types --test lib/*.test.ts                   # 41 pruebas
node scripts/e2e-curacion.mjs                                          # candados de punta a punta, sin llamar al modelo
```

## Ejemplos publicados en la app (primera corrida de cada póliza, sin seleccionar)

Modelo: `Azure OpenAI · gpt-4.1-mini-2025-04-14` · Prompt `v1.3-2026-11-25` · temperatura 0.

| Póliza | Páginas | Tiempo | Tokens (entrada / salida) | Ítems | Citas verificadas | Palabras (póliza → resumen) | INFLESZ (póliza → resumen) |
|---|---|---|---|---|---|---|---|
| Celu Seguro (anonimizada: 13 datos) | 17 | 26 s | 13.845 / 3.064 | 23 | 96 % | 7.355 → 462 | 42 → 65 |
| Viajero Seguro | 13 | 37 s | 9.396 / 4.141 | 34 | 91 % | 4.851 → 659 | 43 → 60 |
| Protección de Tarjeta Plus | 18 | 49 s | 15.110 / 5.085 | 37 | 100 % | 8.414 → 811 | 41 → 57 |

## Prueba de corte del consejo (3 rondas por póliza, prompt v1.3)

**Criterio fijado por el consejo:** menos de 60 s y 94 % o más de citas verificadas, en 3 corridas seguidas por póliza.

| Póliza | Ronda 1 | Ronda 2 | Ronda 3 |
|---|---|---|---|
| Tarjeta Plus | 100 % · 49 s | 100 % · 42 s | 100 % · 41 s |
| Celu Seguro | 96 % · 26 s | 96 % · 24 s | 96 % · 27 s |
| Viajero Seguro | **91 %** · 37 s | 100 % · 39 s | 97 % · 35 s |

- **Resultado:** 8 de 9 corridas cumplen. El tiempo se cumple en las 9.
- **Decisión de Omar (25-nov):** presentar B (el pipeline con los 4 candados) y **contarlo tal cual**.
- **Por qué no es un error que llegue al cliente:** las citas no verificadas quedan bloqueadas para Legal. El porcentaje mide cuánto debe tocar Legal.
- **Qué quedó sin verificar en las corridas** (en todos los casos el validador acertó al marcarlo):
  - «citas» inventadas para decir que algo no aparece («No se menciona deducible…»);
  - filas de tabla combinadas con una nota al pie de otro lugar;
  - datos de contacto de secciones distintas.

**Historial de la prueba:**

| Paso | Corridas que cumplen |
|---|---|
| Primera corrida (prompt v1.2, validador original) | 2 de 9 |
| Mismos resultados, re-puntuados con el validador ajustado al formato de PDF real (viñetas, «Página N de M», tablas y fragmentos del mismo pasaje) | 8 de 9 |
| Nueva corrida con prompt v1.3 | 8 de 9 |

Los ajustes del validador conservan la regla central: **una cita inventada nunca sale como verificada** (está cubierto por pruebas).

## Cifras agregadas que usa la presentación (lámina 7)

| Cifra en la lámina | Cálculo | Fuente |
|---|---|---|
| **24–49 s** por póliza | Mínimo y máximo de las 9 corridas con el prompt v1.3 | Prueba de corte |
| **−91 %** de palabras | (7.355 + 4.851 + 8.414) = 20.620 → (462 + 659 + 811) = 1.932; reducción del 90,6 % | Ejemplos publicados |
| **~6.900 → 460–810** palabras | Promedio de las pólizas: 6.873; rango de los resúmenes: 462–811 | Ejemplos publicados |
| **91–100 %** de citas verificadas | Mínimo y máximo de las 9 corridas; el resto se bloquea para Legal | Prueba de corte |
| **0** citas inventadas aceptadas (ya no va en la lámina; sirve si preguntan) | 5 citas inventadas, mezclas de fragmentos no contiguos, fragmentos fuera de orden o inventados: ninguna sale como verificada | `app/lib/validate.test.ts` (34 de 34 pruebas pasan en total) |
| **INFLESZ 41–43 → 57–65** | Escala Szigriszt-Pazos / INFLESZ para español | Ejemplos publicados |

## Candados (pruebas de punta a punta, sin llamar al modelo)

| Candado | Resultado |
|---|---|
| 1 · Tipo de documento | La ficha comercial se bloquea (HTTP 422) con la frase literal; la tensión «cambiazo» se detecta |
| 2 · Anonimización | Celu: 13 datos reemplazados; el nombre del asegurado no aparece en el texto curado |
| 3 · Fuente validada | Sin validar → 428 · texto alterado → 409 · firma falsa → 403 |
| 4 · Secciones mínimas | Póliza incompleta: sin confirmar → 422; confirmada → 200, con la constancia firmada |

## Curación a Markdown (26-nov)

La curación convierte el texto del PDF en un documento Markdown limpio antes de que Legal lo certifique (`app/lib/markdown.ts`, sin IA): quita el índice y los «Página N de M», une las líneas cortadas y marca capítulos y artículos como títulos. No cambia ninguna palabra del contrato (cubierto por pruebas: 41 de 41). La fuente certificada se puede descargar en `.md` con la constancia de firma (revisor, fecha y huella).

**Por qué:** el índice repetía los títulos de los artículos y el resaltado de una cita aproximada podía caer en el índice (caso real: «Presentar documentos», art. 11 de Tarjeta Plus). Además, ahora la cita aproximada se ubica por votación de 4-gramas (la zona que concentra más coincidencias), no por la primera coincidencia.

**Efectos medidos (prueba en vivo, una corrida por póliza):**

| Póliza | Palabras de la póliza (crudo → Markdown) | INFLESZ de la póliza (crudo → Markdown) | Citas verificadas | Artículos reflejados |
|---|---|---|---|---|
| Celu | 7.424 → 7.389 | 42 → 48 | 96 % | 3/24 |
| Viajero | 4.942 → 4.915 | 44 → 47 | 100 % | 8/19 |
| Tarjeta Plus | 8.585 → 8.428 | 44 → 48 | 100 % | 10/25 (antes /50: el índice duplicaba los artículos) |

- El INFLESZ de la póliza sube porque ahora se mide sobre el texto limpio: los cortes de línea del PDF y el índice distorsionaban el conteo de oraciones. La lámina 7 usa 47–48 → 57–68.
- Los resultados precalculados verifican igual sobre el Markdown que sobre el texto crudo (21/23, 31/34, 37/37).

## Segunda prueba en vivo: validador con cifras del anexo (26-nov, prompt v1.4)

**Qué cambió:** el validador acepta una cifra si está en su cita **o en una línea del anexo de curación** que firmó Legal (sin contar el número de orden de la línea). Sigue siendo código, sin IA; en la revisión de Legal el ítem muestra el chip «📎 Cifra del anexo certificado» con la línea de donde sale. Cubierto por pruebas (35 de 35).

Mismo método: Playwright por la interfaz, 3 pólizas × 3 rondas. La ronda 2 de Celu se cortó por una caída de red del equipo (`ERR_NETWORK_IO_SUSPENDED`) y se repitió.

| Póliza | Ronda 1 | Ronda 2 | Ronda 3 |
|---|---|---|---|
| Celu Seguro | 96 % · 29 s · 494 pal. | 96 % · 31 s · 512 pal. | **92 %** · 31 s · 483 pal. |
| Viajero Seguro | 94 % · 30 s · 672 pal. | **91 %** · 34 s · 625 pal. | 97 % · 32 s · 652 pal. |
| Protección de Tarjeta Plus | 97 % · 48 s · 838 pal. | 100 % · 43 s · 862 pal. | 97 % · 42 s · 812 pal. |

- **Tiempo:** 29–48 s. **Palabras:** 20.951 → 1.947–2.004 por ronda (−90 %). **INFLESZ:** 42–44 → 57–68.
- **Criterio del consejo (≥ 94 % de citas):** 7 de 9 corridas.
- **Cifras de Tarjeta Plus:** 38 de 38, 34 de 36 y 36 de 36 ítems con cifras respaldadas (antes, 30 a 34). Entre 6 y 8 ítems por corrida se respaldan con el anexo.
- Estas son las cifras de la lámina 7.

## Primera prueba en vivo por la interfaz (26-nov, prompt v1.4, antes de ajustar el validador)

**Cómo se hizo:** Playwright maneja la app en Docker como lo haría una persona: carga la póliza, completa las observaciones con las respuestas de ejemplo, certifica la fuente, elige la guía «Cercana» y genera. 3 pólizas × 3 rondas = 9 generaciones con Azure OpenAI gpt-4.1-mini. Las cifras son las que muestra la app en pantalla. Sin errores de consola.

| Póliza | Ronda 1 | Ronda 2 | Ronda 3 |
|---|---|---|---|
| Celu Seguro (2 observaciones) | 93 % · 31 s · 496 pal. | 96 % · 38 s · 531 pal. | 96 % · 31 s · 535 pal. |
| Viajero Seguro (3 observaciones) | 97 % · 40 s · 748 pal. | **89 %** · 26 s · 558 pal. | 100 % · 36 s · 659 pal. |
| Protección de Tarjeta Plus (7 observaciones) | 93 % · 45 s · 922 pal. | 100 % · 42 s · 872 pal. | 100 % · 43 s · 898 pal. |

(Porcentaje = citas verificadas literalmente.)

- **Tiempo:** 26–45 s. **Palabras:** 20.951 → 1.961–2.166 por ronda (−90 %). **INFLESZ:** 42–44 → 57–67.
- **Contra el criterio del consejo (≥ 94 % de citas):** 6 de 9 corridas. Con v1.3 fueron 8 de 9.
- **Hallazgo: cifras del anexo citadas desde la cláusula original.** En Tarjeta Plus, entre 6 y 7 ítems por corrida usan cifras del socio (S/ 3000, 72 horas, 30 días) pero citan la cláusula con «XX» y no la línea del anexo; el validador los bloquea por «cifra sin respaldo» (30 a 34 de 36 a 40 ítems con cifras respaldadas). Solo la ronda 1 citó el anexo (3 ítems). Nada llega mal al cliente, pero Legal tiene más ítems por resolver. La regla 11 del prompt no basta para que el modelo cite el anexo de forma estable.
- Estas cifras se reemplazaron por las de la segunda prueba en vivo.

## Flujo de cinco pasos: observaciones y anexo de curación (25-nov, prompt v1.4)

**Observaciones detectadas sin IA** (prueba de punta a punta `scripts/e2e-curacion.mjs`):

| Póliza | Observaciones | Para Legal | Para el socio |
|---|---|---|---|
| Tarjeta Plus | 7 | «y/o» (90), remisiones (3) | 3 grupos de plazos «XX» (10 en total), montos, entidad y canal |
| Celu Seguro | 2 | «y/o» (59), remisiones (3) | — (el paquete trae sus particulares) |
| Viajero Seguro | 3 | «y/o» (18), remisiones (2) | montos |

- Sin resolver las observaciones, la certificación responde **422**. Con respuestas, el anexo queda dentro del texto firmado y los candados 1 a 4 siguen pasando.
- Las remisiones se cuentan como frases que mandan a otra parte («en los numerales A, B…»), no como títulos de artículo. Por eso el prototipo cuenta 2 o 3 por póliza, y el análisis amplio de `docs/analisis-polizas.md` cuenta más.

**Generación con anexo** (Tarjeta Plus, guía «Cercana», respuestas de ejemplo del socio):

| Corrida | Tiempo | Citas verificadas | Ítems que citan el anexo |
|---|---|---|---|
| Prompt v1.4 sin ejemplo en la regla 11 | 34 s | 86 % | 0: el modelo usó las cifras del anexo pero citó la cláusula con «XX»; el validador las bloqueó como cifras sin respaldo |
| Prompt v1.4 con ejemplo en la regla 11 | 31 s | 95 % (35 de 37) | 5, todos verificados: plazos de 24 h, 72 h y 30 días, suma S/ 3000, prima S/ 9.90 y canal del socio |

La segunda corrida reemplaza al ejemplo publicado de Tarjeta Plus (`public/samples/tarjeta-plus.json`). Los ejemplos de Celu y Viajero siguen siendo la primera corrida de la prueba de corte (v1.3).

## Historial: pólizas de ejemplo ficticias (24-nov, prompt v1.2)

Las primeras métricas se tomaron sobre las pólizas ficticias, que ahora están en `app/data/samples/` y solo se usan en las pruebas:

| Medida | Resultado |
|---|---|
| Tiempo | 30–44 s |
| Citas verificadas | 87–100 % |
| Palabras | 4.739 de promedio → 670–945 |
| INFLESZ | 52–53 → 57–65 |

Se reemplazaron por las pólizas públicas, que son las que pide el reto.
