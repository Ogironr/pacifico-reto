# Reporte de QA: prototipo "Póliza Clara"
Fecha: 2026-11-24 (17:48 aprox.)
Verificado contra: `docs/backlog.md` (M1 a M7, S1 a S4, C1, C2). M8 (Vercel) está **PENDIENTE** por acuerdo y no cuenta como fallo.
Código revisado: `app/` (Next.js 15). No se modificó código de la implementación.

## 0. Advertencia sobre el entorno (importante)

- **No existe un contenedor ni una imagen `poliza-clara:latest`.** `docker ps -a` y `docker images poliza-clara` vuelven vacíos. `docker buildx history ls` muestra 3 builds `app` con estado **Error** (8 a 16 min cada uno). El último log dice `RUN npm ci` → `npm error code ETIMEDOUT ... registry.npmjs.org/tslib/-/tslib-2.9.1.tgz`. Es un problema de red del build, no del código. Había un cuarto `docker compose up -d --build` en curso desde las 17:27, y a las 17:48 todavía no generaba imagen.
- **Lo que responde en http://localhost:3000 es un `next dev` del host** (PID 34412, `node ... next dev -p 3000`), no Docker. Todas las pruebas de API se hicieron contra ese servidor, que sirve el mismo código fuente. Cuando el build termine, el contenedor no podrá publicar el puerto 3000 mientras ese proceso siga escuchando.
- Por eso las verificaciones `docker exec` (bundle `/app/.next/static`, `ls -la /app`) **no se pudieron ejecutar**. Las reemplacé por verificaciones equivalentes sobre el bundle local y el que sirve el servidor (sección 3). Al final de esa sección están los comandos para cerrar el hueco.

Niveles de verificación usados: **EJECUTADO-PASA** (se corrió algo y pasó), **SOLO ESTÁTICO** (revisión de código o compilación, sin ejecutar la UI), **NO VERIFICADO**, **FALLA**, **PENDIENTE**.

## 1. Pruebas unitarias y evaluación de fidelidad

| Comando (desde `app/`) | Resultado |
|---|---|
| `npm test` | exit 0. 7 pruebas, 7 pasan, 0 fallan (incluye "citas inventadas NUNCA se verifican (100%)" y el anclaje que nunca ancla citas inventadas) |
| `npx tsc --noEmit -p .` | exit 0, sin errores de tipos |
| `node --experimental-strip-types scripts/evalq.ts celular viaje tarjeta` | exit 0 (ver tabla) |

| Póliza (precalculada) | Ítems | Citas verificadas | Ítems con cifra sin respaldo | Tiempo (meta) |
|---|---|---|---|---|
| celular | 30 | 30 (100 %) | 2 | 29 s |
| viaje | 45 | 39 (87 %), 6 "aproximadas" | 6 | 44 s |
| tarjeta | 47 | 47 (100 %) | 1 | 44 s |

Revisé a mano las cifras marcadas. La mayoría son detecciones correctas del validador: por ejemplo "S/ 29.90" no está en su cita, el modelo usó "..." aunque el prompt lo prohíbe, y en tarjeta aparece "deducible S/ 50" que no está en la cita. Hay un **falso positivo**: viaje, "Carencia", cifra "1". Sale de la palabra "una" (artículo indefinido), que el validador lee como número (ver bug B6).

## 2. API (contra `next dev` en localhost:3000)

| Prueba | Resultado |
|---|---|
| POST /api/simplify, texto de 499 caracteres | **400** `El texto es muy corto para ser una póliza (mínimo 500 caracteres).` |
| POST /api/simplify, texto de 174 000 caracteres | **413** `El texto supera el límite de 150,000 caracteres.` |
| POST /api/simplify, JSON inválido (`{"text": "abc`) | **400** `Solicitud inválida.` |
| POST /api/extract sin cuerpo | **400** `Adjunta un archivo PDF.` |
| POST /api/extract, multipart sin campo `file` | **400** `Adjunta un archivo PDF.` |
| POST /api/extract, PDF con texto (generado a mano) | **200**, texto extraído |
| POST /api/extract, PDF sin texto (página en blanco, simula escaneado) | **422** `No se pudo extraer texto (¿PDF escaneado?). Usa la opción pegar texto.` |
| POST /api/extract, archivo de 5 MB | **413** `El PDF supera 4 MB. Usa la opción pegar texto.` |
| POST /api/extract, `text/plain` | **415** `Solo se aceptan archivos PDF.` |
| **Llamada real única** POST /api/simplify con `public/samples/celular.txt` | **200**, `content-type: application/x-ndjson`, **total 33,8 s** (primer byte 6,3 s). 48 eventos: 47 `progress` y el último `result`. `ResumenSchema.safeParse` → **true**. Meta: `Azure OpenAI · gpt-4.1-mini-2025-04-14`, prompt v1.2, 34 s, 10 056 tokens de entrada y 4 823 de salida. 31 ítems, 29 verificados (94 %) tras anclar 5. 1 cita no encontrada ("Deducibles"), 1 aproximada ("Aviso a la aseguradora"), 2 con cifra sin respaldo. Secciones: cubre 4, no_cubre 6, montos 5, como_reclamar 6, pagos 4, contactos 2, glosario 4 |

Las cabeceras de seguridad están presentes (`X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`).

## 3. Seguridad de llaves

Ejecutado (sin imprimir valores):
- `.env` local: la única variable secreta con valor es `AZURE_OPENAI_API_KEY`. No hay `NEXT_PUBLIC_*` en el código, y `process.env` solo se lee en `lib/llm.ts` y `lib/guard.ts`, que son de servidor. `app/page.tsx` (cliente) no importa `lib/llm.ts`.
- Busqué los nombres `AZURE_OPENAI_API_KEY|ANTHROPIC_API_KEY|OPENAI_API_KEY` en `app/.next/static` y `app/public`: **0 archivos**.
- Comparé el valor real de la llave (leído de `.env` en un script, sin imprimirlo) contra los 26 archivos de `.next/static` y `public`: **0 coincidencias**.
- Comparé el valor de la llave y del endpoint contra lo que el servidor envía al navegador: HTML de `/` y `/acerca`, los JS de `/_next/static` referenciados por `/` (11,1 MB), y las cabeceras y el cuerpo NDJSON de la llamada real. Resultado: **ausente en todos** (ni el valor ni los nombres de variable).
- Revisión estática: `.dockerignore` excluye `.env` y `.env.*` (salvo `.env.example`, que tiene los valores vacíos). La etapa final del `Dockerfile` copia solo `.next/standalone`, `.next/static` y `public`. `docker-compose.yml` inyecta las variables en tiempo de ejecución.

**NO EJECUTADO (no hay contenedor):** el `grep` dentro de `/app/.next/static` del contenedor y el `ls -la /app`. Para cerrarlo:
```
# detener el next dev que ocupa :3000, y luego
docker compose up -d --build          # requiere red estable hacia registry.npmjs.org
C=$(docker ps --filter ancestor=poliza-clara:latest --format '{{.Names}}')
docker exec $C sh -c 'grep -rlE "AZURE_OPENAI_API_KEY|ANTHROPIC_API_KEY|OPENAI_API_KEY" /app/.next/static /app/public | wc -l'   # esperado 0
docker exec $C sh -c 'grep -rl "$AZURE_OPENAI_API_KEY" /app/.next/static /app/public | wc -l'                                  # esperado 0
docker exec $C ls -la /app            # esperado: sin .env
```
La verificación en las DevTools de la URL pública (el CA dice "se verifica en las DevTools del despliegue") queda para M8.

## 4. Resultado por criterio de aceptación

| CA | Veredicto | Evidencia |
|---|---|---|
| **M1** Selector de pólizas de ejemplo y texto completo en pantalla | PASA (SOLO ESTÁTICO) | `page.tsx:344-348` muestra 3 botones; `loadSample` (`page.tsx:69-78`) carga `/samples/<id>.txt` en el textarea. Los 3 `.txt` existen (31 a 35 KB) |
| **M1** Sin nombre, DNI ni datos personales | **FALLA (literal)** | Los 3 `.txt` traen nombre, DNI, domicilio y correo del asegurado, todos rotulados "(FICTICIO)": `celular.txt:254-257`, `tarjeta.txt:230-233,240`, `viaje.txt:240-244`. No son datos reales, pero el CA dice "ninguna". Lo decide el PO |
| **M2** Texto pegado con límite de 150 000 y mensaje claro sin llamada | PASA (EJECUTADO en servidor + ESTÁTICO en cliente) | El servidor devuelve 413 (sección 2). En el cliente, `page.tsx:151` corta antes del `fetch` con un mensaje, y el contador `page.tsx:362-364` se pone en rojo |
| **M3** Llave fuera del bundle y de la red | PASA (EJECUTADO localmente); contenedor y Vercel NO VERIFICADOS | Sección 3 |
| **M3** Respuesta cumple el esquema; si es inválida, error legible | PASA (EJECUTADO el camino feliz); el camino de error es SOLO ESTÁTICO | Llamada real: zod OK. Ante un JSON inválido, `route.ts:52-56` envía `{type:"error"}` y el cliente lo muestra (`page.tsx:182,190-192`). No pude forzar una respuesta inválida del modelo. Nota: el esquema usa `montos`/`referencia` en lugar de `montos_limites_deducibles`/`referencia_clausula` y agrega `pagos_y_cancelacion` (`schema.ts:3-12,32`) |
| **M3** Prompt: cifras literales, nada inventado, no_cubre no vacío | PASA (SOLO ESTÁTICO) | `prompt.ts:16-19` (reglas 1 a 4) |
| **M3** Póliza de ejemplo en 60 s o menos | PASA (EJECUTADO) | Celular: 33,8 s en vivo. Precalculados: 29, 44 y 44 s |
| **M4** Cita buscada tras normalizar | PASA (EJECUTADO) | Prueba unitaria 1. `validate.ts:16-66` normaliza espacios, mayúsculas, comillas, guiones y tildes. Ver B5 (citas genéricas cortas) |
| **M4** Cifras del texto claro presentes en la cita | PASA (EJECUTADO) con falsos positivos | Prueba 5 y evalq. Ver B6 y B7 |
| **M4** Alerta si no_cubre está vacío | PASA (SOLO ESTÁTICO) | `page.tsx:462`, texto algo distinto: "No se detectaron exclusiones en el resumen: revisar la póliza antes de aprobar." |
| **M4** % global de verificados | PASA (SOLO ESTÁTICO) | `page.tsx:432` |
| **M4** Cita inventada marcada "no verificada" 100 % | PASA (EJECUTADO) | Prueba 2: 5 citas inventadas más 1 cita "Frankenstein", en las 3 pólizas |
| **M5** Indicador verde/rojo por ítem | PASA (SOLO ESTÁTICO) | `ClientDoc.tsx:112-116` (`pc-v ok/no`), chips en `page.tsx:549-556` |
| **M5** Aviso fijo "no reemplaza tu póliza" | PASA (SOLO ESTÁTICO) | `ClientDoc.tsx:138-140`: "Este resumen no reemplaza tu póliza; en caso de diferencia prevalecen sus condiciones…" |
| **M5** Legible a 375 px | NO VERIFICADO visualmente (CSS parece correcto) | `globals.css:38,86,95` pasa a una columna con menos de 900 px; `ClientDoc.tsx:53` (`@media max-width:480px`); viewport en `layout.tsx:9`. No pude renderizar en un navegador |
| **M6** Clic en ítem: resaltado y desplazamiento | **FALLA parcial** | `page.tsx:254-257,290-293`. Las citas que se solapan con otra se descartan del render, así que no se resaltan ni se desplazan. Medí con los precalculados: viaje 14 de 45 ítems, celular 1 de 30, tarjeta 1 de 47 (B1) |
| **M6** Editar texto_claro y marca "Editado por revisor" | PASA (SOLO ESTÁTICO) | `page.tsx:208-222,566,569-583` |
| **M6** Aprobar deshabilitado con ítems bloqueantes | PASA (SOLO ESTÁTICO), con desviación | Botón en `page.tsx:488` (`disabled={stats.blocking > 0 \|\| ...}`) y una segunda guarda en `page.tsx:260`. `isBlocking` (`types.ts:25-28`) bloquea "aproximada", "no encontrada" y cifras sin respaldo. Desviación: editar no desbloquea por sí solo (hay que revalidar), y una casilla "Lo revisé y lo confirmo" (`page.tsx:603-606`) desbloquea sin editar. Es más estricto en un punto y más laxo en otro (B9) |
| **M6** Registra Aprobado, revisor y fecha-hora (local) | PASA (SOLO ESTÁTICO) | `page.tsx:259-265,489-496`. Cualquier edición posterior anula la aprobación (`page.tsx:209`) |
| **M7** Sin aprobación: marca "BORRADOR – NO PUBLICAR" | PASA (SOLO ESTÁTICO), con riesgo | `ClientDoc.tsx:80` y el nombre de archivo `-BORRADOR` (`page.tsx:275`). Riesgo: hay una sola marca centrada en todo el documento, y al imprimir varias páginas la mayoría queda sin marca (B4) |
| **M7** HTML autocontenido e imprimible | PASA (SOLO ESTÁTICO) | `page.tsx:267-278`: CSS en línea y logo como data URL; `@media print` en `ClientDoc.tsx:54`. No probé la impresión real a PDF |
| **M7** Pie con producto, fecha, revisor y "Generado con asistencia de IA (Claude) y revisado por Legal" | PASA parcial (SOLO ESTÁTICO) | `ClientDoc.tsx:141-147`. Producto, revisor y fecha están. El texto dice "Generado con asistencia de IA (Azure OpenAI · gpt-4.1-mini…) y revisado por Legal". Además dice "revisado por Legal" también en el borrador (B3) |
| **M8** Despliegue en Vercel | **PENDIENTE** | No se ha hecho. Nota: `ACCESS_CODE` no está definido en `.env`, así que la URL pública quedaría protegida solo por el rate limit |
| **S1** PDF con texto hasta un tamaño definido, texto mostrado antes de generar | PASA (EJECUTADO API) / SOLO ESTÁTICO en UI | 200 con texto, 413 con más de 4 MB. El texto va al textarea (`page.tsx:91-93`) |
| **S1** PDF escaneado: "Usa la opción pegar texto" | PASA (EJECUTADO) | 422 con ese mensaje |
| **S2** Métricas: tiempo, % verificadas, legibilidad, palabras | PASA parcial (SOLO ESTÁTICO) | `page.tsx:430-437`. Usa INFLESZ (Szigriszt-Pazos, `validate.ts:199-237`), no Fernández-Huerta como pide el backlog (B11) |
| **S3** Página /acerca: modelo y versión, verde = "la cita existe" | PASA parcial (EJECUTADO: la página carga; contenido SOLO ESTÁTICO) | `acerca/page.tsx:35` muestra `modelLabel()`, que es el nombre del deployment y no necesariamente la versión, y la línea 55 aclara qué significa verde. Pero la línea 25 dice "Claude lee la póliza" y la 38 "desplegada en Vercel", lo que no coincide con el estado real (B3) |
| **S4** Resultado precalculado con un clic, rotulado | PASA parcial (SOLO ESTÁTICO) | `page.tsx:198-205,413-417`; rótulo "(precalculado)" en `page.tsx:431`. Brecha: el botón no está disponible mientras se genera. No hay cancelación ni corte a los 60 s, así que si la API se cuelga hay que esperar (B2) |
| **C1** Marca por socio: logo y color sin regenerar | PASA parcial (SOLO ESTÁTICO) | El color se aplica con `--brand` en la vista y en el HTML exportado (`ClientDoc.tsx:79`), y es estado local, sin regenerar. No hay un selector de socios con logos predefinidos: el socio viene amarrado a la póliza de ejemplo y el logo hay que subirlo a mano (`page.tsx:14-16,77,392-395`) |
| **C2** Alerta "Posibles exclusiones omitidas: N" | **FALLA (no implementado)** | No existe esa heurística ni ese texto. Solo hay cobertura por artículo ("N artículos no reflejados", `page.tsx:474-483`) |

**Regresiones:** no encontré ninguna. La suite completa (7/7) y `tsc` están en verde.

## 5. Bugs y brechas (priorizados)

### Bloqueantes para la demo
- **B0 (entorno, no es código).** La imagen Docker no se construye (`npm ci` ETIMEDOUT en 3 intentos) y `next dev` (PID 34412) ocupa el puerto 3000. Ningún entregable en contenedor está verificado. Para M8 en Vercel no aplica, pero hay que resolverlo si la demo depende de Docker.

### Importantes
- **B1. Resaltado de citas solapadas** (`app/page.tsx:290`: `if (r[0] < pos) continue;`). Si la cita de un ítem se solapa con una anterior, no se renderiza su `<mark>`. Entonces `#hl-current` no existe y el clic no resalta ni desplaza (`page.tsx:254-257`). Lo reproduje con el precalculado de viaje: 14 de 45 ítems no se pueden ubicar, sobre todo exclusiones que citan el encabezado común "5.1. Quedan excluidos…". Afecta el CA central de M6.
- **B2. S4: sin salida durante la carga** (`app/page.tsx:326-336,413`). El botón "Usar resultado precalculado" solo aparece en la pantalla de entrada. No hay botón de cancelar ni timeout del lado cliente, y el servidor tiene `maxDuration = 300` (`route.ts:7`). Si la API tarda más de 60 s, el presentador no puede pasar al resultado precalculado "con un clic".
- **B3. La IA declarada no coincide con la IA usada.** El proveedor por defecto y el de las pruebas es Azure OpenAI (gpt-4.1-mini), pero la UI dice "Claude": `app/page.tsx:331` ("Claude analiza…"), `app/page.tsx:420` ("de ahí a Claude (Anthropic)") y `app/acerca/page.tsx:25` ("Claude lee la póliza"). Además, `acerca/page.tsx:38` dice "desplegada en Vercel" sin estarlo todavía. El pie `components/ClientDoc.tsx:147` dice "y revisado por Legal" incluso en el borrador no aprobado. El reto exige declarar las herramientas con exactitud.
- **B4. Marca de agua BORRADOR única** (`components/ClientDoc.tsx:52,80`). `.pc-wm` es `position:absolute; inset:0` sobre todo el documento, que con 30 a 47 ítems ocupa varias páginas. Al imprimir a PDF, la marca aparece una sola vez, centrada, y la mayoría de páginas queda sin ella. No lo verifiqué en un navegador; es un riesgo detectado en la revisión de código.
- **B5. Citas genéricas cortas se verifican** (`lib/validate.ts:130`, mínimo 8 caracteres). Por ejemplo, la cita "LA COMPAÑÍA" sale como `verificada` (probado). Un ítem inventado sin cifras y con una cita genérica pasaría en verde y no bloquearía la aprobación. Está mitigado por la revisión de Legal y lo declara `/acerca`, pero debilita la tesis de "cada afirmación anclada".
- **B10 (M1, decisión del PO).** Las pólizas de ejemplo incluyen nombre, DNI, domicilio y correo ficticios (`celular.txt:254-257`, `tarjeta.txt:230-240`, `viaje.txt:240-244`). Literalmente incumple el CA.

### Menores
- **B6.** `lib/validate.ts:88`: `una`/`uno` → "1" produce falsos "cifra sin respaldo" cuando "una" es artículo. Ejemplo: viaje, "Carencia es el tiempo… para que una cobertura…" → `['1']`. Bloquea ítems de más y obliga a usar la confirmación manual.
- **B7.** `lib/validate.ts:79`: el regex `\d[\d.,\s]*\d` fusiona cifras separadas por coma y espacio: `"30, 48"` → `"3048"` (probado). Falla de forma segura, porque bloquea de más.
- **B8.** `app/page.tsx:277`: `URL.revokeObjectURL` inmediatamente después de `a.click()` puede abortar la descarga en algunos navegadores. Conviene diferirlo.
- **B9.** M6: la casilla "Lo revisé contra la póliza y lo confirmo" (`page.tsx:603-606`, `types.ts:26`) desbloquea la aprobación sin editar ni descartar, cosa que el CA no contempla. A la vez, editar solo `texto_claro` de un ítem con cita no encontrada no lo desbloquea. Hay que validar el criterio con el PO.
- **B11.** S2 usa INFLESZ (Szigriszt-Pazos) en lugar de Fernández-Huerta (`lib/validate.ts:199-237`).
- **B12.** El esquema difiere de los nombres del backlog (`montos` y `referencia` frente a `montos_limites_deducibles` y `referencia_clausula`, más `pagos_y_cancelacion`) en `lib/schema.ts:3-12,32`. Es funcionalmente equivalente.
- **B13.** `lib/guard.ts` y `route.ts:10`: el rate limit cuenta también las solicitudes inválidas (400/413), y el límite por IP en memoria no es fiable entre instancias serverless.
- **B14.** C2 no está implementado.

## 6. Recomendación
El núcleo de la tesis (M3 y M4) está verificado con ejecución real: esquema OK, 33,8 s, validador sin falsos "verificada" ante citas inventadas, y la llave no aparece en lo que recibe el navegador local. Antes de la demo:
1. Corregir B1 (resaltado en M6) y B3 (declaración de la IA). Ambos se notan en una demo de 6 minutos.
2. Resolver B2 si se depende de la API en vivo.
3. Resolver B0 o abandonar Docker, y hacer M8 con la verificación de llaves en las DevTools de la URL pública. El `docker exec` de la sección 3 sigue pendiente.
4. Revisar en un navegador real el ancho de 375 px y la impresión a PDF (B4). Hoy solo tienen revisión estática.
