# Métricas del prototipo

Última medición: 25-nov-2026. Todas las cifras de la presentación salen de aquí.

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
node --experimental-strip-types --test lib/*.test.ts                   # 34 pruebas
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
