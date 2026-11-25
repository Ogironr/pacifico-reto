# Métricas del prototipo

Última medición: 25-nov-2026. Todas las cifras de la presentación salen de aquí.

> **Alcance:** las métricas se midieron sobre las **3 pólizas de ejemplo ficticias** (`app/public/samples/*.txt`). Las pólizas públicas reales entran por el pipeline de curación (candados) y sus métricas se agregarán cuando estén procesadas.

## Cómo reproducirlas

Desde `app/`:

```bash
node --experimental-strip-types scripts/metrics.ts      # legibilidad, palabras, % de citas verificadas
node --experimental-strip-types --test lib/validate.test.ts   # pruebas del validador
node scripts/precompute.mjs celular viaje tarjeta        # regenera los resultados (requiere la app corriendo y la llave en .env)
```

## Resultados por póliza (precalculados actuales)

Modelo: `Azure OpenAI · gpt-4.1-mini-2025-04-14` · Prompt `v1.2-2026-11-24` · temperatura 0.

| Póliza | Tiempo | Tokens (entrada / salida) | Ítems | Citas verificadas | Palabras (póliza → resumen) | INFLESZ (póliza → resumen) |
|---|---|---|---|---|---|---|
| Celular | 36 s | 10.023 / 4.553 | 31 | 97 % | 4.962 → 672 | 53 «algo difícil» → 65 «normal» |
| Viaje | 44 s | 9.943 / 6.713 | 45 | 87 % | 4.739 → 921 | 52 «algo difícil» → 57 «normal» |
| Tarjeta | 44 s | 9.311 / 5.935 | 47 | 100 % | 4.516 → 945 | 53 «algo difícil» → 62 «normal» |

"Citas verificadas" significa que la cita existe literalmente en la póliza, después del anclaje automático al texto exacto. El resto queda bloqueado para revisión de Legal.

## Cifras agregadas que usa la presentación

| Cifra en la lámina | Cálculo | Fuente |
|---|---|---|
| **30–44 s** por póliza | Rango de todas las corridas registradas: 30 s (celular, 25-nov), 33,8 s (corrida de QA), 36 / 44 / 44 s (precalculados actuales) | Esta tabla y `docs/qa-report.md` |
| **−82 %** de palabras | (4.962 + 4.739 + 4.516) = 14.217 → (672 + 921 + 945) = 2.538; reducción del 82,1 % | Esta tabla |
| **~4.700 → 670–945** palabras | Promedio de las pólizas: 4.739; rango de los resúmenes: 672–945 | Esta tabla |
| **87–100 %** de citas verificadas | Mínimo (viaje) y máximo (tarjeta) | Esta tabla |
| **0** citas inventadas aceptadas | 5 citas inventadas × 3 pólizas, más citas armadas con fragmentos no contiguos: ninguna sale como verificada | `app/lib/validate.test.ts` (9 de 9 pruebas pasan) |
| **INFLESZ 52–53 → 57–65** | Escala Szigriszt-Pazos / INFLESZ para español | Esta tabla |

## Pendiente

- Medir las 3 pólizas públicas curadas y anonimizadas y reemplazar estas cifras en la lámina 7.
- La meta de tiempo del backlog es de 60 s o menos por póliza; hoy se cumple.
