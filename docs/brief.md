# Póliza Clara: Brief de producto
Última actualización: 2026-11-25
Responsable: Omar (postulación a Gerente Adjunto de IA e Innovación, Seguros Embebidos)
Entrega: **26-nov-2026, 18:00**. Son dos piezas: (1) un prototipo web funcionando y (2) un planteamiento de 10 láminas como máximo. Se presenta en 20 minutos.

---

## 1. Problema: dos dolores, una causa

**Dolor 1: el cliente.** En seguros embebidos la venta ocurre en segundos, dentro del canal de un socio, y el cliente no estaba buscando un seguro. Después recibe entre 20 y 40 páginas de lenguaje legal. No las lee y no sabe qué le cubre, qué no le cubre ni qué hacer ante un siniestro. El resultado son reclamos, llamadas y desconfianza hacia la aseguradora y hacia el socio.

**Dolor 2: el equipo interno.** La SBS exige información clara sin perder precisión legal. Hoy producir esa versión clara toma semanas de idas y vueltas entre Legal, Marketing y Diseño. El trabajo se repite por cada producto y por cada socio, y vuelve a empezar cuando cambia el condicionado.

**Causa común.** No existe una fuente única, vigente y validada de cada póliza a partir de la cual derivar versiones claras. Cada área trabaja sobre el documento que tiene a mano. La prueba está en los tres documentos reales disponibles (Pacífico Seguros, en `docs/polizas/`), que son de tres tipos distintos:

| Archivo | Qué es realmente | Implicancia |
|---|---|---|
| `POLIZA CELU SEGURO.pdf` (17 págs.) | Paquete completo: carta, resumen, condiciones generales, condiciones particulares, solicitud y certificado | Fuente contractual válida, pero **contiene datos personales** (nombre en la carta) |
| `poliza completa VIAJERO_SEGURO para Landing.pdf` (13 págs.) | Condiciones generales y particulares (cancelación de viaje) | Fuente contractual válida |
| `proteccion-de-tarjeta-coberturas.pdf` (4 págs.) | **Ficha comercial**, no la póliza ("Priman los términos… de la póliza") | **No es fuente válida.** Además muestra una tensión a revisar: ofrece cobertura por fraude, "cambiazo" incluido, y a la vez excluye "Fraude o estafa de cualquier tipo" |

Sin un paso de curación, un agente resumiría con toda tranquilidad la ficha comercial como si fuera la póliza, y también enviaría datos personales al LLM.

## 2. Solución: dos capas, cada una resuelve un dolor

| Capa | Qué hace | Dolor que ataca |
|---|---|---|
| **A. Pipeline gobernado de curación** | Convierte cada documento recibido en una **fuente única por versión de producto**: Markdown con ID por cláusula, tipo de documento clasificado, datos personales removidos, completitud verificada y **validación de Legal**. Solo una fuente en estado "validada" puede alimentar al agente | Dolor 2 (y es condición del 1) |
| **B. Simplificación con citas verificadas** | Desde la fuente validada, la IA redacta el Resumen claro. Cada afirmación lleva una cita literal y la referencia a su cláusula, un validador determinístico comprueba cada cita y cada cifra, y la revisión se hace por rol y en paralelo | Dolor 1, y reduce el trabajo humano del 2 |
| **C. Plantillas por socio** | Marketing define el tono y Diseño la plantilla visual **una sola vez por socio**. El resumen se compone sobre esa plantilla, de modo que el trabajo de diseño deja de hacerse por documento | Dolor 2 |

Propuesta de valor: *"Curamos una vez por versión, la IA redacta con cita, la cláusula manda y Legal firma."*

## 3. Usuarios y stakeholders

| Actor | Qué necesita | Rol en la solución |
|---|---|---|
| **Cliente final** | Entender en 2 minutos qué cubre, qué no, cuánto y cómo reclamar | Consume el resumen publicado |
| **Legal** | Fidelidad garantizada; revisar solo lo dudoso | Valida la **fuente** (una vez por versión) y la fidelidad del resumen (solo ítems marcados o diff) |
| **Marketing** | Tono consistente sin reescribir cada documento | Define la guía de tono y el glosario de lenguaje simple (una vez) y revisa el tono en paralelo con Legal |
| **Diseño** | No maquetar cada documento a mano | Define la plantilla por socio (una vez) |
| **Producto / Canal (owner)** | Saber qué versión está vigente y en qué socio | Registra producto, versión, vigencia y socio, y avisa cambios de condicionado |
| **Socio comercial** | Material listo, con su marca y en su canal | Recibe el HTML o PDF publicado |
| **Cumplimiento / Conducta de Mercado** | Evidencia auditable ante la SBS | Audita el linaje (resumen ↔ cláusula ↔ versión ↔ aprobador) |
| **Equipo de IA e Innovación** | Operar el pipeline | Dueño técnico del pipeline y de sus métricas |

## 4. Gobierno de datos y proceso de curación

### 4.1 Ciclo de vida (por versión de producto)
```
Recibido → Curado (automático) → Fuente validada (Legal) → Borrador IA → En revisión (Legal ∥ Marketing) → Aprobado → Publicado (por socio) → Obsoleto
                 └→ Rechazado (no contractual / incompleto / PII sin resolver)
```
- **Gate 1:** sin "Fuente validada" no se puede generar.
- **Gate 2:** sin "Aprobado" no se puede publicar.
- Cuando entra una versión nueva del condicionado, la anterior pasa a Obsoleto y se calcula el **diff por cláusula**. Solo los ítems del resumen que citan cláusulas cambiadas vuelven a revisión.

### 4.2 Curación automática (qué hace la máquina)
1. Conversión de PDF (o Word) a Markdown, con anclas e ID por cláusula o artículo.
2. **Clasificación del tipo de documento:** paquete contractual, condicionado, o material comercial. Este último se rechaza como fuente.
3. **Detección y redacción de datos personales** (nombres, DNI, correo, teléfono, dirección, N° de póliza o certificado) **antes** de cualquier llamada al LLM.
4. **Checklist de completitud:** coberturas, exclusiones, procedimiento de siniestro, plazos, montos y deducibles, contactos o canales de reclamo, y definiciones.
5. Hash de la fuente y metadatos de catálogo (producto, versión, código de registro SBS, vigencia, socio, owner).

Las personas no curan. Solo confirman o rechazan lo que la máquina marcó.

### 4.3 Criterios de "documento curado y vigente"
- Es contractual (condiciones generales y particulares del producto), no material comercial.
- Tiene producto, versión, código SBS *(si aplica)*, vigencia y owner registrados, y no existe una versión más reciente en el catálogo.
- El texto está completo: el conteo de páginas y artículos coincide con el original, y las cláusulas tienen ID.
- No contiene datos personales, o están redactados y confirmados.
- El checklist de completitud está en verde, o cada faltante está justificado por Legal.
- Lleva la validación de Legal con nombre, fecha y hash de la fuente.

### 4.4 RACI
R = ejecuta · A = aprueba/responde · C = consultado · I = informado

| Actividad | Legal | Marketing | Diseño | Producto/Canal | Cumplimiento | Equipo IA |
|---|---|---|---|---|---|---|
| Registrar producto, versión y vigencia | I | I | – | **A/R** | I | C |
| Curación automática (MD, tipo, PII, completitud) | I | – | – | I | I | **A/R** |
| Validar la fuente (fidelidad y vigencia) | **A/R** | – | – | C | I | C |
| Reglas de simplificación y glosario canónico (una vez) | **A** | R | – | C | C | C |
| Guía de tono (una vez) | C | **A/R** | – | C | I | – |
| Plantilla visual por socio (una vez por socio) | I | C | **A/R** | C | – | – |
| Revisar la fidelidad del resumen | **A/R** | – | – | I | I | – |
| Revisar el tono del resumen (en paralelo) | I | **R** | – | I | – | – |
| Publicar al socio | I | I | – | **A/R** | I | C |
| Auditoría y conformidad SBS | C | – | – | C | **A/R** | C |

**Decisión de diseño:** Marketing y Diseño **no validan la fuente**. Validan sus plantillas una vez. Si tres áreas firman cada documento, se reconstruye el ida y vuelta que se quiere eliminar.

### 4.5 SLAs objetivo (supuestos, a calibrar en el piloto)
| Paso | SLA |
|---|---|
| Curación automática | < 10 min |
| Validación de la fuente por Legal | ≤ 1 día hábil, una vez por versión |
| Borrador IA y validador | < 2 min |
| Revisión Legal ∥ Marketing | ≤ 4 h hábiles, sobre ítems marcados |
| Nuevo socio sobre un producto ya aprobado | Mismo día: solo cambian la plantilla y las condiciones particulares |
| Cambio de condicionado | Re-revisión solo de lo afectado por el diff, ≤ 1 día hábil |

## 5. Posición crítica: ¿esto resuelve el dolor 2?

**Necesario, pero no suficiente.** Coincido con el arquitecto en lo central: curar una vez por versión, citar por cláusula, revisar en paralelo y por rol, convertir el diseño en plantilla, reutilizar producto por socio y hacer diff por versión. Esto elimina el **trabajo** repetido. Hay cuatro puntos en los que discrepo o agrego:

1. **Las semanas son espera, no trabajo.** Lo probable es que el tiempo se vaya en colas y rondas, no en redactar. La herramienta no elimina esa espera si no se acuerdan dos cosas antes: (a) un **contrato de simplificación** firmado por Legal (qué se puede parafrasear, qué se copia literal, glosario canónico) para que no se discuta de nuevo en cada documento, y (b) SLAs con dueño. Ese acuerdo es el verdadero desbloqueador; la herramienta lo vuelve cumplible y medible.
2. **Solo Legal valida la fuente.** El pedido original dice "validado por Legal, Marketing y Diseño". Recomiendo que Marketing y Diseño validen plantillas y no fuentes. Si no, el gobierno se convierte en el nuevo cuello de botella.
3. **El PDF no debería ser la fuente en producción.** PDF a Markdown sirve para el prototipo. En producción, la fuente correcta es el condicionado maestro registrado ante la SBS (Word o gestor documental). Extraer de un PDF es una tolerancia, no la arquitectura.
4. **"Semanas a horas" es una hipótesis, no un dato.** No tenemos línea base. En el piloto hay que medir el *lead time* (de recibido a publicado) separado del *touch time* (horas de trabajo real por área) y presentar la meta como hipótesis.

**Valor adicional que no se pidió:** la curación detecta tensiones entre el material comercial y el contrato (el caso de tarjeta). Es un control de conducta de mercado con valor propio para Cumplimiento. En la presentación conviene plantearlo como "tensión a revisar por Legal", no como "error de la empresa", porque la póliza completa podría resolverlo con coberturas específicas.

## 6. Alcance

### Prototipo (26-nov)
- **Ya construido (M1–M7, según `qa-report.md`):** generación estructurada, validador de citas y cifras, revisión lado a lado, aprobación y exportación a HTML.
- **Se agrega:** curación mínima de las 3 pólizas reales (Markdown con ID por cláusula, clasificación de tipo, redacción de PII y checklist de completitud), catálogo con estados y **gate "Fuente validada por Legal"** antes de generar. La ficha de tarjeta se rechaza en vivo como fuente.
- Las pólizas ficticias se retiran del selector.

### Solo en arquitectura y roadmap (no en el prototipo)
Flujo multiusuario con roles reales, revisión paralela con SLAs y notificaciones, diff por cláusula entre versiones, persistencia y log de auditoría, integración con el gestor documental y con el registro SBS, plantillas por socio administrables, y publicación automatizada hacia el canal del socio.

### Fuera de alcance
OCR de escaneados, chat con el cliente, multi-idioma, y procesar condiciones particulares de clientes reales en producción hasta tener un DPA con el proveedor de LLM.

## 7. Principios de rigor legal
1. **Trazabilidad total:** cita literal y cláusula para cada afirmación. Si no hay cita, no se publica.
2. **Verificación determinística** de citas y cifras. Lo no verificado bloquea la aprobación.
3. **Aprobación humana** de Legal: la IA solo produce borradores.
4. **Exclusiones nunca omitidas:** si la sección queda vacía, se alerta.
5. **Cifras y plazos literales.**
6. **Terminología fija** según el glosario canónico aprobado por Legal.
7. **No interpretar ni prometer.** Se incluye el aviso "este resumen no reemplaza la póliza".
8. **Solo fuentes validadas:** el agente nunca lee un documento que no esté en estado "Fuente validada" *(nuevo)*.
9. **Linaje:** cada resumen publicado guarda el hash de la fuente, los IDs de cláusula, la versión del prompt y del modelo, y los aprobadores *(nuevo)*.
10. **Transparencia sobre la IA:** se declara el modelo, para qué se usa y la versión de prompt.

## 8. Métricas de éxito

| Dolor | Métrica | Meta piloto | Medición |
|---|---|---|---|
| 2 | Lead time por producto y socio (de recibido a publicado) | < 2 días hábiles *(hipótesis; línea base "semanas" sin cifra)* | Marcas de estado |
| 2 | Touch time de Legal por resumen | Tendencia decreciente; meta ≤ 1 h | Tiempo en revisión |
| 2 | Rondas de revisión por resumen | ≤ 1 | Transiciones de estado |
| 2 | Nuevo socio sobre un producto aprobado | Mismo día, sin re-curar | Catálogo |
| Gobierno | Resúmenes publicados con fuente vigente, validada y con linaje completo | 100 % | Catálogo y auditoría |
| Gobierno | Datos personales enviados al LLM | 0 | Log del detector de PII |
| Gobierno | Documentos no contractuales rechazados como fuente | 100 % | Clasificador y revisión |
| 1 | Citas verificadas automáticamente antes de la revisión humana | ≥ 95 % (100 % en lo publicado) | Validador |
| 1 | Comprensión del cliente (3 preguntas clave) | ≥ 80 % de aciertos | Prueba con usuarios |
| 1 | Legibilidad (INFLESZ) | "Bastante fácil" o mejor *(umbral a validar)* | Cálculo automático |
| 1 | Reclamos y llamadas por "no sabía qué cubría" | −20 % a 6 meses *(tentativa; línea base interna)* | CRM y reclamos |

## 9. Riesgos y mitigaciones

| Riesgo | Impacto | Mitigación |
|---|---|---|
| Alucinación o paráfrasis infiel | Alto | Cita obligatoria, validador, vista lado a lado y Legal |
| Omisión de exclusiones | Alto | Sección obligatoria, checklist de completitud y alerta |
| **Fuente equivocada** (ficha comercial u otro producto) *(nuevo)* | Alto | Clasificador de tipo, rechazo automático y Gate 1 de Legal |
| **Versión desfasada** (se resume un condicionado ya reemplazado) *(nuevo)* | Alto | Catálogo con vigencia, estado Obsoleto, diff por cláusula y bloqueo de publicación sobre fuentes obsoletas |
| **Datos personales hacia el LLM** (confirmado en CELU) *(nuevo)* | Alto (Ley 29733) | Redacción de PII antes del LLM, confirmación humana, log, y DPA y no-retención con el proveedor |
| **Curación manual como nuevo cuello de botella** *(nuevo)* | Alto: anula el beneficio | Curación automática, personas solo como gate, solo Legal valida la fuente y SLAs |
| **Gobierno decorativo** (estados sin persistencia ni auditoría) *(nuevo)* | Medio | En el prototipo se declara como simulación local; en el roadmap, persistencia y log |
| Contradicción entre material comercial y contrato *(nuevo)* | Medio (conducta de mercado) | Se reporta como tensión a Legal y Cumplimiento |
| Extracción de PDF con pérdida (tablas, columnas) | Medio | Conteo de páginas y artículos, vista del Markdown y fuente maestra en Word en producción |
| Sobreconfianza en el verde | Medio | En la UI se explica que verde significa "la cita existe", no "es correcto" |
| Dependencia del proveedor | Bajo | El prototipo ya es agnóstico al proveedor (esquema JSON propio) |

## 10. Referencias regulatorias (Perú)
| Norma | Relevancia | Estado |
|---|---|---|
| Res. SBS N° 4143-2019, Reglamento de Gestión de Conducta de Mercado del Sistema de Seguros (El Peruano, 12-09-2019) | Transparencia, contenido de la póliza y del resumen, póliza electrónica, condiciones mínimas | Norma verificada; **artículo del "resumen" a verificar** en el texto consolidado |
| Modificatorias Res. SBS 01147-2021 y 00890-2025, entre otras | Ajustes vigentes | Existencia verificada |
| Ley N° 29946, Ley del Contrato de Seguro | Contenido de la póliza y cargas ante siniestro | Artículos a verificar |
| Reglamento de Comercialización de Productos de Seguros (Res. SBS 1121-2017 y modificatorias) | Comercializadores y bancaseguros (canal embebido) | Número y vigencia a verificar |
| Ley N° 29733 de Protección de Datos Personales y su reglamento | PII en el paquete contractual y envío a un LLM | A validar con Cumplimiento y el DPO |

Supuesto: el producto no reemplaza el resumen regulatorio; lo produce más rápido y con trazabilidad. Además, el paquete CELU ya trae un "Resumen" propio. El planteamiento debería mostrar en qué mejora al existente (citas, legibilidad, pasos para reclamar).

## 11. Herramientas de IA a declarar
| Herramienta | Uso |
|---|---|
| **Azure OpenAI, gpt-4.1-mini** (`gpt-4.1-mini-2025-04-14`), llamado desde el servidor | Motor del prototipo: resumen estructurado con citas. La arquitectura es **agnóstica al proveedor** (esquema JSON y prompt versionado propios) |
| Validador determinístico (sin IA) | Verificación de citas, cifras y completitud, y detección de PII |
| Claude Code (Anthropic) | Construcción del prototipo, QA y redacción del brief, el backlog y las láminas |
| *(Completar)* | Diseño de láminas o imágenes, si aplica |

**Despliegue:** hoy corre en local (Docker y `next dev`). Vercel está pendiente (M8). La UI todavía menciona "Claude" como motor (B3 del QA) y hay que corregirlo antes de declarar.

## 12. Esquema del planteamiento (10 láminas como máximo)
*Supuesto: la lista "Debe cubrir:" llegó truncada. Contrastar con el correo original si se recupera.*

1. **Dos dolores, una causa.** El cliente recibe 40 páginas y el equipo pierde semanas por producto y socio. Causa: no hay fuente única gobernada.
2. **Evidencia.** 3 documentos reales, 3 tipos distintos, PII y una tensión comercial/contractual. "Sin curación, la IA resume lo equivocado."
3. **Usuarios y qué necesita cada uno**, incluido qué deja de hacer cada área.
4. **Solución en dos capas:** pipeline gobernado (dolor 2) y resumen con citas (dolor 1), más plantillas por socio.
5. **Demo en vivo (unos 6 minutos):** catálogo, rechazo de la ficha comercial, PII redactada, Legal valida la fuente, resumen, cita no verificada, aprobación y exportación.
6. **Rigor legal:** 10 principios y el validador. "La IA redacta, la cláusula manda, Legal firma."
7. **Gobierno:** ciclo de vida, gates, RACI y SLAs. Qué cambia en el proceso: revisión en paralelo, diseño como plantilla, reutilización y diff.
8. **Arquitectura, marco SBS y datos personales:** pipeline, LLM agnóstico, llave en el servidor, Ley 29733.
9. **Métricas por dolor y riesgos**, con la posición honesta de que "semanas a horas" es una hipótesis a medir.
10. **Roadmap** (piloto con 1 producto y 2 socios en 4-6 semanas, luego diff, auditoría e integración con el gestor documental), **herramientas de IA usadas** y qué decisiones se piden: contrato de simplificación con Legal y SLAs.

## 13. Preguntas abiertas
- ¿Se usan en la demo pública las pólizas reales de Pacífico? Hay que confirmar que son documentos públicos (la versión "para Landing" sugiere que sí) y **no mostrar el nombre de la persona que aparece en CELU**.
- ¿Existe la póliza completa de Protección de Tarjeta? Sin ella, tarjeta solo sirve para demostrar el rechazo.
- Línea base real de semanas por producto y de reclamos.
- Artículo y contenido mínimo del "resumen" en la Res. SBS 4143-2019.
- ¿Se recupera la lista "Debe cubrir:" del correo?

## Registro de cambios
- 2026-11-24: Versión inicial.
- 2026-11-25: Redefinición de alcance pedida por Omar. Dos dolores explícitos, se usan pólizas reales, nueva capa de pipeline gobernado de curación (sección 4), posición crítica (sección 5), riesgos nuevos (fuente equivocada, versión desfasada, PII, curación como cuello de botella), principios 8 y 9, métricas separadas por dolor, herramientas actualizadas a Azure OpenAI gpt-4.1-mini (agnóstico al proveedor) y nuevo esquema de láminas. **Cambio frente a lo pedido:** se recomienda que solo Legal valide la fuente y que Marketing y Diseño validen plantillas (ver sección 5.2).
