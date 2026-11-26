# Contenido de las láminas: Póliza Clara

**Fuente única del contenido de la presentación.** Cualquier cambio de texto se hace primero aquí y después en `poliza-clara.html`.

- **Formato:** 10 láminas, lectura primero (se envían por correo) y exposición de 20 minutos.
- **Diseño:** estilo «póliza anotada» con la paleta de Pacífico, generado con la skill frontend-slides.
- **Estructura:** responde a los 6 puntos de «Debe cubrir» y a los 5 de «Qué vamos a valorar» del correo del reto.
- **Pies de página:** solo el número de página; la portada lleva «Autor: Omar Giron».
- **Publicada en:** https://poliza-clara-five.vercel.app/presentacion (solo lectura: sin modo edición y con noindex). Cada lámina tiene su enlace: `…/presentacion#3`. **Para republicar tras un cambio**, desde `app/`: `npm run sync:presentacion` y luego `npx vercel deploy --prod`.
- **Tipografía estandarizada:** cuatro fuentes con un papel fijo (Instrument Serif para títulos y cifras, Geist para el texto, Geist Mono para etiquetas y Newsreader solo para simular el texto legal). Los tamaños salen de una escala única definida al inicio de `poliza-clara.html`: título 76 · cifra 64 · afirmación 27 · título de tarjeta 26 · ítem 22 · texto 21 · detalle 17 · etiqueta 17 · chip 14. La cursiva solo va en la parte destacada de cada título. Excepciones a propósito: portada, encabezado de lámina, texto legal simulado y la maqueta del documento del cliente (lámina 7).
- **Fuentes de las cifras:** [`docs/metricas-prototipo.md`](../metricas-prototipo.md) y [`docs/analisis-polizas.md`](../analisis-polizas.md).

## Pendientes de completar

| Dónde | Qué falta |
|---|---|
| Lámina 7 | Nombre del `[Socio]` en la maqueta del cliente (el video ya está enlazado) |

## Mapa contra el correo

| Lámina | «Debe cubrir» | «Qué vamos a valorar» |
|---|---|---|
| 2, 3 | 1. Cómo entiendes el problema y a quién le duele más | Entendimiento del problema y del negocio |
| 4 | 2. Tu propuesta y por qué esa y no otra | Criterio: qué hiciste, qué no y por qué |
| 5 | 3. Arquitectura: componentes, datos y modelos | — |
| 6 | 4. Riesgos; Legal y Cumplimiento | Riesgo legal y regulatorio de la IA |
| 7 | — | Que el prototipo funcione y sea claro para el cliente |
| 8 | 5. Cómo medirías el éxito | — |
| 9, 10 | 6. Producción: equipo, etapas y socios | Visión para escalar y liderar al equipo |

## Guion de tiempo (20 minutos)

| Lámina | Minutos | Acumulado |
|---|---|---|
| 1 Portada | 1 | 1 |
| 2 Problema | 2 | 3 |
| 3 Evidencia | 2 | 5 |
| 4 Criterio | 2 | 7 |
| 5 Arquitectura | 2 | 9 |
| 6 Riesgo legal | 2 | 11 |
| 7 Prototipo y demo | 6 | 17 |
| 8 Medición | 1 | 18 |
| 9 Escala | 1 | 19 |
| 10 Liderazgo | 1 | 20 |

---

## 01 · Portada

**Etiqueta (esquina superior izquierda, como en las demás láminas):** Seguros Embebidos · IA e Innovación
**Título:** Póliza *Clara*

**Texto legal de ejemplo (izquierda, con resaltado):**
> ARTÍCULO 5.- EXCLUSIONES. Sin perjuicio de lo establecido en el numeral 4.3 del presente condicionado, LA COMPAÑÍA no será responsable por las pérdidas o daños que sufra el EQUIPO ASEGURADO cuando **la sustracción se produzca sin mediar violencia física o amenaza inminente contra el ASEGURADO¹**, ni por el extravío, olvido o abandono del mismo en lugares públicos o privados, conforme a las definiciones del Artículo 2.

**Versión clara (tarjeta):** Si te roban el celular sin violencia, el seguro no lo cubre. *✓ ¹ Cita literal verificada · Art. 5*

**Subtítulo:** De 40 páginas legales a un documento que el cliente entiende, en minutos, a escala y sin perder rigor: **la IA redacta, la cláusula manda, Legal firma.**

**Pie:** Autor: Omar Giron · 01 / 10

**Animación (en secuencia, ~5 s):** aparece el artículo (0,2 s) → se resalta la cláusula (1,1–2,2 s) → se dibuja la conexión (2,3 s) → aparecen «Póliza Clara» y la versión clara (2,8–3,4 s) → «✓ Cita literal verificada» (4,2 s) → subtítulo (4,6 s). Cuenta la tesis sin palabras: primero está la cláusula, la IA la traduce y el sistema la verifica.

**Fondo:** liso, sin renglones ni línea de margen (en toda la presentación).

**Notas del orador (1 min):**
Abrir con la tesis en una frase. La lámina ya muestra la idea completa: a la izquierda, lo que recibe el cliente; a la derecha, lo que debería entender, con su respaldo literal. El reto tiene dos dolores, el del cliente y el del equipo interno. Hoy muestro cómo resolvemos los dos y por qué el segundo es el que de verdad limita la escala.

**Fuente:** el texto legal es de la póliza de ejemplo ficticia (`app/public/samples/celular.txt`), con fines ilustrativos.

---

## 02 · Entender el problema

**Etiqueta:** 01 · Entender caso de uso
**Título:** En embebidos, el seguro se compra *sin buscarlo*

**Línea de tiempo del cliente:**

| Momento | Hito | Detalle |
|---|---|---|
| 0 s | Compra en el socio | Celular, pasaje o cuenta |
| + 3 s | Acepta el seguro | En el checkout, sin buscar |
| + 1 día | Recibe la póliza | 20 a 40 páginas legales |
| *Nadie lee las 40 páginas · meses después* | | |
| + meses | **El siniestro** | «¿Esto me cubre? ¿Qué hago?» |

**Dolor 1 · El cliente (y el socio que se lo vendió):** No sabe qué le cubre, qué no ni qué hacer. Se entera el día del siniestro y reclama a la aseguradora, pero también al socio: la tienda, la aerolínea o el banco. El socio paga en reputación y en ventas que se caen.

**Dolor 2 · El equipo interno (y el socio que espera):** Cada socio multiplica el trabajo.

Cadena causal: **Socio** (su marca y su canal) → **Marketing** (adapta el tono) → **Diseño** (maqueta el formato) → **Legal** (revisa otra vez ↺).

Ejemplo: 10 productos × 15 socios = 150 documentos; cada cambio del condicionado los reabre y el socio no lanza hasta tenerlos.

**Afirmación:** **¿A quién le duele más?** Al cliente, primero. Pero lo que **limita la escala** es el dolor 2, que nace de multiplicar productos por socios. La causa común: **no existe una fuente única, vigente y validada de cada póliza.**

**Quiénes son los socios (para responder si preguntan):** son las empresas que venden el seguro dentro de su propio canal. Son tipos de socio, no socios reales de la aseguradora verificados.

| Tipo de socio | Seguro embebido típico | Momento de la venta |
|---|---|---|
| Tiendas de electro y retail | Protección del equipo, garantía extendida | Al pagar, en tienda o en el e-commerce |
| Operadores de telefonía | Protección del celular | Al contratar el plan o renovar el equipo |
| Aerolíneas, agencias y OTAs | Asistencia en viaje, cancelación, equipaje | En el checkout del pasaje |
| Bancos y emisores de tarjetas | Protección de tarjeta, fraude, retiro forzado | Al abrir la cuenta o recibir la tarjeta |
| Fintech y billeteras digitales | Protección de saldo, desgravamen | Dentro de la app |
| Marketplaces y e-commerce | Protección de compra | En el carrito |
| Concesionarios y movilidad | Vehicular, accidentes del conductor | Al comprar o financiar |

Correspondencia con las pólizas analizadas: Celu Seguro → tienda u operador; Viajero Seguro → aerolínea o agencia (su PDF dice «para landing»); Protección de Tarjeta → banco emisor.

**Notas del orador (2 min):**
En embebidos el cliente no fue a buscar un seguro: lo aceptó en tres segundos dentro de otra compra. El tramo punteado es el problema: entre que recibe la póliza y el día del siniestro pasan meses sin que nadie la lea.

Los dos dolores están conectados por el socio. Cuando hay un siniestro, el cliente reclama también en la tienda o en la aerolínea, así que al socio le importa que el documento sea claro. Y el socio pone las condiciones del retrabajo interno: su marca, su tono y su canal obligan a Marketing a adaptar el texto y a Diseño a maquetarlo de nuevo, y cualquier cambio de palabra o de jerarquía puede alterar el sentido de una cobertura, así que vuelve a Legal. Multiplicado por productos y por socios, eso son las semanas. Por eso la propuesta separa lo que cambia por socio (tono y plantilla, que se aprueban una vez) de lo que no cambia (la cláusula aprobada).

**Fuente:** el correo del reto (contexto y problema). El ejemplo 10 × 15 es ilustrativo; no es un dato de la aseguradora.

---

## 03 · Evidencia

**Etiqueta:** 01 · Analicemos tres pólizas públicas de Pacífico Seguros
**Título:** Tres productos, *tres documentos distintos*

| Documento | Qué es | Riesgo (en la lámina) |
|---|---|---|
| Celu Seguro · 17 págs. | **Paquete completo**: carta, resumen, condiciones generales y particulares, solicitud y certificado | ⚠ Trae datos personales del asegurado |
| Viajero Seguro · 13 págs. | **Condicionado «para landing»**: generales y particulares en una versión para la web del canal | ⚠ ¿Versión vigente? Nadie lo garantiza |
| Tarjeta Plus · 18 págs. | **Solo condiciones generales**: 3 capítulos y artículos numerados; remite a las «Condiciones Particulares» | ⚠ Sin montos: van en las particulares |

**Oportunidades de mejora en la curación** (dos bloques; cada caso con un ejemplo real):

**Lo que decide Legal (Legal firma)**

*Ambigüedades del texto*

| Caso | Ejemplo en la lámina | En el prototipo |
|---|---|---|
| «y/o»: ¿uno, otro o ambos? | «Tarjetas de Débito y/o Crédito»: cambia la cobertura | Sí: observación; Legal fija la lectura |
| Remite a otro artículo | «las coberturas citadas en los numerales A, B, C, D y E» | Sí: observación; Legal fija el criterio |
| Cubre y excluye lo mismo | «cambiazo» cubierto; «fraude de cualquier tipo» excluido | Sí: detección de tensiones |
| Palabra con sentido legal propio | DINERO o TITULAR: al glosario, con su cita | Sí: glosario con cita |

*Gobierno del documento*

| Caso | Ejemplo en la lámina | En el prototipo |
|---|---|---|
| ¿Es la versión vigente? | Viajero es «para landing»: Legal confirma versión y fecha | Sí: firma de la fuente |
| ¿Es la póliza o un folleto? | «Priman los términos… de la póliza»: se rechaza | Sí: control de tipo de documento |
| ¿Falta una sección clave? | Sin exclusiones o sin cómo reclamar: Legal lo confirma | Sí: checklist de secciones mínimas |
| ¿Quién responde? | Nombre, fecha y huella: si el texto cambia, la firma no vale | Sí: registro firmado (HMAC); texto alterado → 409 |

**Datos que faltan (los completa el socio: son sus inputs)**

| Caso | Ejemplo en la lámina | En el prototipo |
|---|---|---|
| Plazos en blanco | «hasta XX horas previas al bloqueo» (10 veces) | Sí |
| Montos del plan | Suma asegurada, prima y deducible, sin cifra | Sí (suma y prima) |
| Quién es y por dónde se avisa | «la ENTIDAD… indicada en las Condiciones Particulares» | Sí |
| Cobro y cancelación en su canal | Cargo en la tarjeta, el recibo o el pasaje | Pendiente (única etiqueta en la lámina) |

**Qué significa cada estado:**
- **En prototipo:** funciona hoy (`app/lib/observaciones.ts`, sin IA). La curación lista cada caso como una observación; Legal elige un criterio o el socio completa el dato, y las respuestas se firman con la fuente como «anexo de curación». El modelo cita el anexo y el validador lo comprueba.
- **Pendiente:** solo «cómo se cobra y cómo se cancela en su canal». Es el único que lleva etiqueta en la lámina; los demás no la llevan porque funcionan.

**Afirmación:** **Primero certificamos, después la IA interpreta.** La curación, con código e IA, detecta cada caso; Legal y el socio lo resuelven y firman una versión vigente, con responsable y fecha. La IA solo redacta sobre esa versión.

*Por qué este mensaje:* el error más caro es que la IA interprete bien un documento equivocado, desactualizado o ambiguo. Por eso el gobierno va antes de la IA: cada documento tiene responsable, versión vigente y firma. Detalle técnico (para preguntas): las respuestas se firman con la fuente como «anexo de curación» y el resumen las cita.

**Notas del orador (2 min):**
Pedí tres pólizas y recibí tres formas distintas de documento: un paquete contractual con datos personales de un asegurado, un condicionado armado para la web de un canal y unas condiciones generales que no traen montos. Al leerlas aparecen dos tipos de problema. El primero son ambigüedades que la IA no debe resolver sola. Por ejemplo, «Tarjetas de Débito y/o Crédito»: si lo resume como «y» o como «o», cambia la cobertura; eso lo decide Legal. El segundo son datos que simplemente no están en la póliza: Tarjeta Plus deja diez plazos en «XX», y ese número lo pone cada socio. Por eso la curación marca, Legal o el socio responden, y la respuesta se firma con la fuente. En la demo se ve: el resumen dice «24 horas» y cita la línea del anexo donde el socio lo fijó. Si preguntan por la ficha comercial: es el resumen de marketing del seguro de tarjeta; el control de tipo de documento la rechaza porque ella misma dice que priman los términos de la póliza.

**Fuentes:** citas literales de `app/public/samples/tarjeta-plus.txt` y del análisis de la ficha comercial; conteos en [`docs/analisis-polizas.md`](../analisis-polizas.md) (script `app/scripts/analisis-claridad.ts`, sin IA).

---

## 04 · Propuesta y criterio

**Etiqueta:** 02 · Propuesta y criterio
**Título:** Cinco pasos: *la IA prepara, las personas certifican*

**Flujo de la solución** (cada paso con su responsable y lo que entrega al siguiente):

| Paso | Responsable | Qué hace | Entrega |
|---|---|---|---|
| 1 · Curación y análisis | IA + código | Clasifica, anonimiza y lista las observaciones: ambigüedades y datos faltantes | Observaciones |
| 2 · Certificación | Legal + socio | Resuelve cada observación y firma la fuente vigente | Fuente certificada |
| 3 · Generación simple | IA + Marketing | Redacta con la guía de tono; cada frase cita su cláusula y un validador sin IA la comprueba | Borrador verificado |
| 4 · Aprobación | Legal · revisión humana | Revisa lo marcado y firma. Nada sale sin firma | Versión aprobada |
| 5 · Plantilla del socio | Diseño | El contenido aprobado se acopla a la plantilla de cada socio | Documento listo |

**✓ En la demo, de punta a punta:** los cinco pasos con las tres pólizas públicas: observaciones, firmas de Legal con huella del texto, guía de tono y plantillas de socios ficticios.

**✗ Fuera de alcance, por ahora:** **la difusión por canal** (web del socio, correo, WhatsApp): depende de cada socio. Tampoco un chatbot sin revisión de Legal ni un modelo propio.

**Afirmación:** **¿Por qué esta y no otra?** Un «resumen con ChatGPT» es rápido, pero nadie puede firmar lo que no puede verificar. Aquí la IA hace lo que hace bien (detectar y redactar) y las personas, lo que solo ellas pueden hacer: decidir y firmar.

**Notas del orador (2 min):**
La solución tiene cinco pasos y en cada uno queda claro quién responde. La IA hace dos cosas: detecta lo que hay que resolver y redacta en lenguaje simple. Las personas hacen el resto: Legal resuelve las observaciones (con el socio cuando falta un dato suyo) y firma dos veces, la fuente y el resultado; Marketing pone la voz de la marca y Diseño la plantilla de cada socio, una sola vez. La demo recorre los cinco pasos. Lo único que dejé fuera es la difusión, porque depende del canal de cada socio: no es lo mismo la web de una aerolínea que un correo o un WhatsApp.

**Fuentes:** [`docs/backlog.md`](../backlog.md) (Must, Should, Won't) y el prototipo en `app/`.

---

## 05 · Arquitectura

**Etiqueta:** 03 · Arquitectura a alto nivel
**Título:** Tres carriles, *dos firmas de Legal*

**Terminología usada en toda la presentación:** **3 controles automáticos** (tipo de documento, datos personales y secciones mínimas) + **2 firmas de Legal** (fuente validada y aprobación final) + **2 activos que se aprueban una vez** (guía de tono y glosario; plantilla del socio).

**Diagrama de carriles:**

| Paso | Carril | Qué hace |
|---|---|---|
| 01 · Curación + IA | Automatización + IA | **3 controles + observaciones** (ambigüedades para Legal y datos faltantes para el socio). Controles: tipo de documento (rechaza material comercial), datos personales (anonimiza antes del modelo) y secciones mínimas (si falta una crítica, Legal debe confirmarlo) |
| 02 · Legal firma | **Legal, por documento, con el socio** | Certificación: resuelve las observaciones y confirma la versión vigente. Las respuestas van como «anexo de curación» dentro del texto firmado (huella); sin esto no se genera |
| 03 · IA | Automático | Simplificación: esquema fijo; cada frase trae su cita. Aplica la guía de tono y glosario |
| 04 · Código | Automático | Validador sin IA: cita literal y cifras. Si algo no se verifica, **se bloquea** y vuelve |
| 05 · Legal firma | **Legal, por documento** | Aprobación: nada se publica sin firma |
| 06 · Salida | Automático | Publicación: HTML o PDF con la plantilla del socio |
| Activo | **Marketing + Legal, una vez** | **Guía de tono y glosario** (parte del contrato de simplificación). Alimenta la simplificación |
| Activo | **Diseño, una vez por socio** | **Plantilla del socio** (marca, logo y accesibilidad). Alimenta la publicación |

**Datos:** catálogo por producto, versión, registro SBS, socio y estado. La póliza es dato, nunca instrucción.
**Linaje:** cada frase apunta a su cláusula y a la huella SHA-256 de la fuente que firmó Legal.
**Modelos:** proveedor configurable, hoy Azure OpenAI gpt-4.1-mini, temperatura 0. El control no depende del modelo.


**Notas del orador (2 min):**
Tres carriles con tres ritmos. El celeste es automático: tres controles antes del modelo, la IA y un validador sin IA. El naranja es Legal, que firma dos veces por documento: la fuente y el resultado. El morado es el cambio para Marketing y Diseño: ya no revisan documento por documento; aprueban una vez la guía de tono y la plantilla de cada socio, y todos los documentos las heredan. Ahí se van las idas y vueltas del dolor 2. El ciclo de vida del documento es recibido → curado → fuente validada → borrador → aprobado → publicado → obsoleto al cambiar la versión.

**Fuentes:** el código en `app/lib/curate.ts` (controles de tipo y secciones), `app/lib/anonimizar.ts` (datos personales), `app/lib/validacion.ts` y `app/app/api/validate-source/route.ts` (firma de la fuente), `app/lib/validate.ts` (validador) y `app/lib/llm.ts` (proveedores). Los 3 controles y la firma de la fuente están **construidos y probados** (29 pruebas automáticas y pruebas de punta a punta en Docker; ver [`docs/metricas-prototipo.md`](../metricas-prototipo.md)). En el prototipo, los dos activos son listas cerradas: guías de tono (`app/lib/guia.ts`; el servidor solo acepta una guía por su id, así nadie inyecta instrucciones desde el navegador) y plantillas de socios ficticios (`app/lib/plantillas.ts`). El flujo de aprobación de esos activos por Marketing y Diseño, con usuarios y roles, se construye en DEV (lámina 9).

---

## 06 · Riesgo legal y regulatorio

**Etiqueta:** 04 · Riesgo legal y regulatorio de la IA
**Título:** Que el documento nunca diga *algo distinto* a la póliza

| Riesgo | Control |
|---|---|
| Dice algo distinto o cambia una cifra | Cita literal por frase; cada cifra debe estar en su cita |
| Omite una exclusión | Checklist de secciones mínimas; si falta, Legal debe confirmarlo y queda firmado |
| Fuente equivocada o desfasada | Control de tipo de documento, firma de Legal sobre la fuente y huella SHA-256 |
| Datos personales al modelo | Anonimización antes de cualquier llamada; sin entrenamiento con datos |
| Texto con instrucciones ocultas | La póliza es dato, no instrucción; salida con esquema estricto |
| Paráfrasis imprecisa | El código confirma que la cita existe; que la frase diga lo mismo lo confirma Legal al firmar |

**Legal · por documento:** valida la fuente y aprueba cada resumen. No puede aprobar con citas sin verificar.
**Marketing y Diseño · una vez:** Marketing co-firma con Legal la **guía de tono y glosario**; Diseño aprueba la **plantilla de cada socio**. No revisan documento por documento.
**Cumplimiento:** audita una muestra mensual y recibe las tensiones entre material comercial y contrato.
**Marco (ya no va en la lámina; solo si preguntan):** Ley del Contrato de Seguro (29946), Reglamento de Conducta de Mercado de la SBS y Ley de Protección de Datos Personales (29733).


**Notas del orador (2 min):**
Seré explícito con el límite: verde significa que la cita existe literalmente en la póliza, no que la paráfrasis sea jurídicamente perfecta. Eso lo garantiza la firma de Legal. Lo que sí está probado con pruebas automáticas es que una cita inventada nunca sale como verificada. El contrato de simplificación es lo que convierte a Legal de cuello de botella en dueño del estándar.

**Fuentes:** `app/lib/validate.test.ts`, [`docs/qa-report.md`](../qa-report.md) y la sección de referencias regulatorias de [`docs/brief.md`](../brief.md). **Por verificar:** el artículo exacto sobre el contenido mínimo del «resumen» en la Res. SBS N.° 4143-2019. Antes de citarlo, confirmar en el texto consolidado.

---

## 07 · El prototipo

**Etiqueta:** 05 · El prototipo
**Título:** Lo que ve el cliente, *y cómo se prueba*

**Maqueta del documento del cliente (ejemplo ilustrativo):**
- Encabezado: Ofrecido con tu compra en [Socio] · **Protección de celular** · Te protege si te roban el equipo con violencia o se daña por accidente.
- ✅ **Qué te cubre:** Robo con violencia y daño accidental, hasta la suma de tu certificado.
- ⛔ **Qué NO te cubre:** Robo sin violencia, pérdida u olvido del equipo. *▸ Lo que dice tu póliza · Art. 5*
- 🧭 **Qué hacer si te pasa algo:** 1. Bloquea tu línea · 2. Denuncia el robo · 3. Avisa a la aseguradora
- Pie: Este resumen no reemplaza tu póliza. Aprobado por Legal.

**Marco de la demo:** el video se reproduce dentro de la lámina (`docs/presentacion/Demo_Pacifico_1.mp4`, 2:39, 1920×1080; miniatura en el segundo 15). Debajo: «verla en OneDrive ↗» (https://1drv.ms/v/c/d0b986e866222164/IQDzllcfCbvpQaS652qkGkZIAfFX4rodAgDnrTeCKovL6RI?e=sRDMk3) y «o pruébalo en vivo: poliza-clara-five.vercel.app». Con el foco en el video, las teclas controlan el video; al cambiar de lámina se pausa. `npm run sync:presentacion` copia el video al publicar.

**Resultados medidos** (encabezado: «3 pólizas públicas de 13 a 18 páginas · 9 corridas»). Cuatro tarjetas: cifra, qué mide y una lectura sencilla.

| Cifra | Qué mide | Lectura sencilla |
|---|---|---|
| 29–48 s | Tiempo por póliza | La IA deja listo el borrador en menos de un minuto; Legal revisa sobre algo ya verificado |
| −90 % | Texto que hay que leer | De ~7.000 a ~700 palabras: de unos 35 minutos de lectura a unos 4 |
| Algo difícil → Normal | Legibilidad (INFLESZ 47–48 → 57–68) | Pasa de leerse como un texto especializado a leerse como una noticia |
| 91–100 % | Citas verificadas al pie de la letra | Lo que no se verifica se bloquea para Legal: nunca llega al cliente |

*Supuestos para responder si preguntan:* los minutos de lectura usan 200 palabras por minuto (lectura atenta de un texto no técnico): ~7.000 palabras ≈ 35 min; 480–860 palabras ≈ 2,5–4,5 min. «~700» es el promedio de los resúmenes medidos (480–860). Fuente: [`docs/metricas-prototipo.md`](../metricas-prototipo.md).

**Notas del orador (6 min, demo):**
La demo recorre los cinco pasos de la lámina 4 (la barra de arriba de la app los marca en verde a medida que se completan).
1. **Curación y análisis:** cargar «Protección de Tarjeta Plus». Mostrar el tipo de documento, el checklist de secciones y las 7 observaciones (2 de Legal, 5 del socio, entre ellas los plazos «XX»).
2. **Certificación:** resolver una observación a mano (por ejemplo, el plazo «XX horas antes del bloqueo» = 72) y completar el resto con «Completar con respuestas de ejemplo». Escribir el nombre del revisor y «Certificar fuente». Mostrar que el anexo de curación queda al final del texto, firmado con la huella.
3. **Generación:** elegir la guía de tono «Cercana» (aprobada por Marketing) y generar (unos 30–50 s; si tarda, «Usar resultado precalculado»).
4. **Aprobación de Legal:** hacer clic en un ítem para ver su cita resaltada; mostrar que «24 horas» cita la línea del anexo. Editar una cifra a propósito y mostrar que el validador la bloquea. Confirmar los ítems marcados y aprobar.
5. **Plantilla del socio:** cambiar entre «Banco (demo)» y «Aerolínea (demo)» y exportar el HTML.
6. **Si hay tiempo:** cargar «Ficha comercial de tarjeta · se rechaza» (bloqueo con la razón citada y la tensión del «cambiazo») y «Celu Seguro» (13 datos personales reemplazados antes de llamar al modelo).

**Si preguntan por el 91 % de Viajero:** no es un error que llegue al cliente. Las citas que no se verifican literalmente (el modelo combinó textos de lugares distintos o inventó una «cita» para decir que algo no aparece) quedan bloqueadas para Legal. El porcentaje mide cuánto tiene que tocar Legal, no cuánto se equivoca el documento publicado.

**Plan B:** si la demo en vivo falla o tarda más de 60 s, pasar al video grabado o usar «Usar resultado precalculado».

**Fuentes:** [`docs/metricas-prototipo.md`](../metricas-prototipo.md).

---

## 08 · Cómo medir el éxito

**Etiqueta:** 06 · Cómo medir el éxito
**Título:** Tres niveles de métricas: *proceso, negocio y cliente*

La lámina no lleva cifras. En cada columna, la métrica principal (★) y tres que la explican.

**1 · Proceso · precisión del agente** (en cada documento, automático)

| Métrica | Cómo se mide |
|---|---|
| ★ Precisión de las respuestas | Frases con cita verificada, sin corrección de Legal |
| Cifras con respaldo | Cada monto, plazo o teléfono está en su cita |
| Diferencias resumen–póliza | Auditoría periódica de Cumplimiento |
| Legibilidad | Índice INFLESZ de la póliza frente al resumen |

**2 · Negocio · equipo y socio** (A/B · A: flujo actual · B: Póliza Clara, asignando productos o socios a cada grupo). Responde al dolor 2.

| Métrica | Cómo se mide |
|---|---|
| ★ Lead time del contenido simple | De la póliza (o nueva versión) al resumen aprobado entregado al socio |
| Esfuerzo por póliza | Horas de Legal, Marketing y Diseño en cada resumen |
| Vueltas a Legal | Por documento, en cada cambio |
| Socios por versión certificada | Una certificación, varios socios |

**3 · Cliente · y su socio** (A/B · A: solo póliza · B: póliza + resumen). Responde al dolor 1.

| Métrica | Cómo se mide |
|---|---|
| ★ Cantidad de reclamos | Sobre el total de pólizas vendidas |
| Comprensión | Preguntas: qué cubre, qué no, qué hacer |
| Siniestros avisados fuera de plazo | Sobre el total de siniestros |
| Quejas que llegan al socio | Por socio y producto |

**Si preguntan por cifras (no van en la lámina):** hoy el prototipo verifica entre 91 y 100 % de las citas y sube la legibilidad INFLESZ de 47–48 a 57–68 (prueba en vivo del 26-nov) (ver [`docs/metricas-prototipo.md`](../metricas-prototipo.md)). Las metas del piloto se fijan con los datos del grupo A.

**Afirmación:** **Negocio y cliente se miden con A/B testing.** Un grupo sigue como hoy (A) y otro usa Póliza Clara (B), al mismo tiempo. Así sabemos que la mejora viene de la solución y no de otra causa, y el grupo A nos da la línea base para fijar las metas.

**Notas del orador (1 min):**
Tres niveles. El primero es el proceso: la precisión del agente, que se mide sola en cada documento. Los otros dos se miden con A/B testing. En negocio, la métrica que manda es el lead time: cuánto tarda en salir el contenido simplificado de una póliza, desde que llega hasta que el resumen aprobado se entrega al socio. Termina en la entrega y no en la publicación, porque publicar depende del canal del socio, que queda fuera de alcance. El esfuerzo por póliza lo explica: si bajan el lead time y las horas, el ahorro es real. En cliente, la cantidad de reclamos; si preguntan, se puede abrir por motivo, y el que más debería bajar es «no sabía que no cubría». ¿Por qué A/B? Porque compara dos grupos en el mismo período: si el grupo B mejora y el A no, la mejora es de la solución y no de la temporada o de otra campaña. Y el grupo A es la línea base: por eso no pongo metas inventadas. En negocio, los grupos se arman por producto o por socio, no por documento, para que el mismo equipo no trabaje con los dos flujos a la vez.

**Fuentes:** dolores de la lámina 2; cifras de hoy en [`docs/metricas-prototipo.md`](../metricas-prototipo.md) (citas verificadas 91–100 %, INFLESZ 41–43 → 57–65). Ninguna lámina muestra SLAs ni líneas base inventados.

---

## 09 · De prototipo a producción

**Etiqueta:** 07 · De prototipo a producción
**Título:** DEV, QA y PROD: *producción solo si el piloto funciona*

**Línea de tiempo (proporcional):** DEV · mes 1 a 3 → QA · piloto · mes 4 a 6 → PROD · mes 7. Siete meses en total.

Cada tarjeta tiene alcance (chips), qué se hace (lista corta) y criterio de paso (recuadro).

| Ambiente | Alcance | Qué se hace | Criterio de paso |
|---|---|---|---|
| **DEV · Desarrollo · 3 meses** · Construir sobre el prototipo | Todos los productos · estilos de todos los socios | Catálogo de pólizas y versiones; roles (Legal, socio, Marketing y Diseño); auditoría persistente; curación con IA | **Pasa a QA si** funciona con datos reales y Seguridad lo aprueba |
| **QA · Piloto · 3 meses** · Pilotear con A/B | Varios productos · varios socios | En real, con clientes; grupo A: flujo actual; grupo B: Póliza Clara; métricas de la lámina 8 | **Pasa a PROD si** la precisión se sostiene, el A/B mejora y Legal y Cumplimiento aprueban |
| **PROD · Producción · 1 mes** · Pasar a operación | Por olas | Despliegue; monitoreo; traspaso a operación | **Solo si el piloto funciona;** si no, vuelve a DEV |

**En todo el proceso** (franja inferior):
- **Palanca de escala:** 1 versión certificada × N socios: cada socio solo cambia marca y particulares.
- **Gobierno:** Legal y Cumplimiento aprueban cada paso de ambiente.
- **Socios para producción:** canales del socio, proveedor de IA sin entrenamiento con datos, TI y Seguridad.
- **Cambio en el equipo:** hoy Legal → Marketing → Diseño → Legal ↺. Después: guía y plantilla una vez; solo firma Legal.

**Notas del orador (1 min):**
Siete meses en tres ambientes. Tres meses de desarrollo sobre lo que ya funciona en el prototipo, ya con todos los productos embebidos y los estilos de todos los socios: le faltan catálogo, roles y auditoría persistente. Tres meses de piloto con A/B, con varios productos y socios reales: ahí sale la línea base y se ve si mejora. Y un mes para pasar a producción, solo si el piloto funciona; si no, vuelve a desarrollo. Lo de abajo no es una etapa: corre todo el tiempo. La palanca es reutilizar una versión certificada en muchos socios, Legal y Cumplimiento aprueban cada paso, y el cambio para el equipo es dejar la cadena de idas y vueltas por una sola firma.

---

## 10 · Liderar al equipo

**Etiqueta:** 08 · Liderar al equipo que lo construye
**Título:** Un equipo pequeño, *cada paso con dueño*

**El equipo (tres grupos) y los stakeholders:**

| Grupo | Rol | Qué hace |
|---|---|---|
| Dirección | **Sponsor** | Patrocina, asegura el presupuesto y abre la puerta a los socios |
| Dirección | **Product Owner** | Dueño del backlog y del lead time. Consigue con cada socio sus estilos |
| Dirección | **Líder técnico** | Guía al equipo y responde por calidad, seguridad y entregas |
| Equipo técnico | **Desarrollador backend** | Pipeline, validador, APIs y auditoría |
| Equipo técnico | **Desarrollador frontend** | Pantallas de curación, revisión de Legal y plantillas |
| Equipo técnico | **Arquitecto** | Integración, ambientes DEV, QA y PROD, y datos seguros |
| Negocio · con tiempo asignado | **Legal** | Certifica fuentes, fija criterios y aprueba resúmenes |
| Negocio · con tiempo asignado | **Marketing** | Guía de tono y glosario, una vez |
| Negocio · con tiempo asignado | **Diseño** | Plantilla de cada socio, con los estilos que trae el PO |

**Stakeholders (cuarta columna):**

| Stakeholder | Qué le toca |
|---|---|
| **Socios comerciales** | Dan sus estilos y canal; reciben el resumen |
| **Cumplimiento** | Audita muestras y recibe las tensiones |
| **TI y Seguridad** | Aprueban ambientes y el uso de datos |
| **Atención y siniestros** | Reciben los reclamos; miden si bajan |

**Diseño:** fondo claro como las demás láminas: cuatro columnas con borde de color y cierre con el recuadro de afirmación.

**Cómo lo lideraría:**
1. **La IA propone, una persona firma.**
2. **Lo que no se mide, no se promete.**
3. **Un producto completo** antes que diez a medias.
4. **Legal es parte del equipo**, no una aprobación al final.

**Herramientas:** API de Azure OpenAI · Next.js y TypeScript · Docker · GitHub y CI · ambientes DEV, QA y PROD.

**Cierre:** **Lo que pido:** *este equipo y Legal desde el día uno.* · LA IA REDACTA · LA CLÁUSULA MANDA · LEGAL FIRMA

**Notas del orador (1 min):**
Nueve personas y cada paso con dueño. Arriba, la dirección: el sponsor abre la puerta a los socios, el PO es dueño del lead time y consigue con cada socio sus estilos, y el líder técnico responde por la calidad. El equipo técnico es chico: backend, frontend y un arquitecto para los ambientes y la seguridad de datos. Y negocio con tiempo asignado: Legal certifica y aprueba, Marketing hace la guía de tono una vez y Diseño arma la plantilla de cada socio. Afuera del equipo, pero con algo en juego, están los stakeholders: los socios, que dan sus estilos y reciben el resumen; Cumplimiento, que audita; TI y Seguridad, que aprueban los ambientes; y Atención y siniestros, que reciben los reclamos y nos dirán si bajan. Las herramientas son las del prototipo, llevadas a tres ambientes. Lo que pido es este equipo y a Legal desde el primer día, no al final.

---

## Herramientas usadas (para declarar)

| Herramienta | Para qué |
|---|---|
| Azure OpenAI (gpt-4.1-mini) | Motor del prototipo: redacta el resumen con salida estructurada. El proveedor es configurable; también soporta OpenAI y Anthropic |
| Next.js 15 y TypeScript | La aplicación web y las rutas de servidor (la llave nunca llega al navegador) |
| Docker | Despliegue local reproducible |
| Claude Code | Asistente de programación y equipo de agentes: Product Owner (brief y backlog), redacción de las pólizas de ejemplo ficticias, QA contra los criterios de aceptación |
| Skill roast-room | Consejo de asesores simulados para cuestionar la decisión de alcance |
| Skill frontend-slides | Diseño de esta presentación en HTML |

## Registro de cambios

- 2026-11-25: creación. Contenido extraído de `poliza-clara.html` (versión con diagramas de carriles y línea de tiempo), con las fuentes de cada cifra y las notas del orador.
- 2026-11-25: lámina 3. La tabla de conteos se reemplaza por oportunidades de curación en dos columnas: ambigüedades que decide Legal y datos que completa el socio.
- 2026-11-25: lámina 4. Se reemplaza «qué decidí hacer y qué no» por el flujo de cinco pasos y el alcance de la demo; se quitan la puntuación y el consejo de asesores.
- 2026-11-25: el prototipo recorre los cinco pasos. Observaciones con anexo de curación firmado, guía de tono de Marketing y plantillas de socio. Lámina 3: se quitan las etiquetas salvo «Pendiente»; lámina 5: cajas 01 y 02 actualizadas.
- 2026-11-25: lámina 3, nueva afirmación: «Primero certificamos, después la IA interpreta» (gobierno de documentos, responsables y versiones).
- 2026-11-25: lámina 3. El bloque de Legal pasa a «Lo que decide Legal», con ambigüedades del texto y gobierno del documento (versión, tipo, secciones y responsable); los datos del socio se acortan.
- 2026-11-25: lámina 5. Carril «Automatización + IA», caja «01 · Curación + IA» e íconos en Datos, Linaje y Modelos.
- 2026-11-26: lámina 6. Se quita la línea del marco legal; queda en este archivo como respuesta si preguntan.
- 2026-11-26: lámina 8. Métricas por dolor (cliente y socio; equipo y socio) y rigor como límite; días de ciclo hasta la publicación en el socio.
- 2026-11-26: lámina 8. Métricas por tipo: proceso (precisión del agente) y A/B testing (cliente y equipo).
- 2026-11-26: lámina 8 sin cifras: se quitan metas, valores de hoy y corchetes.
- 2026-11-26: lámina 8. «Reclamos «no sabía que no cubría»» pasa a «Cantidad de reclamos».
- 2026-11-26: lámina 9. Flujo DEV (3 meses) → QA piloto (3 meses) → PROD (1 mes); los complementos pasan a una franja «En todo el proceso».
- 2026-11-26: lámina 9. DEV abarca todos los productos y estilos de socios; el piloto, varios productos y socios. Tarjetas con alcance, lista y criterio de paso.
- 2026-11-26: lámina 9. «Cambio en el equipo» con etiquetas HOY y DESPUÉS.
- 2026-11-26: lámina 8. Tres niveles (proceso, negocio con lead time, cliente con cantidad de reclamos); la afirmación explica el A/B testing.
- 2026-11-26: lámina 8. Lead time hasta la entrega del resumen aprobado al socio; «Horas de trabajo por versión» pasa a «Esfuerzo por póliza».
- 2026-11-26: lámina 10. Equipo por roles (Sponsor, PO, Líder técnico; backend, frontend y arquitecto; Legal, Marketing y Diseño), herramientas, y sin rangos de días.
- 2026-11-26: lámina 10. Se agregan los stakeholders y pasa al diseño claro de las demás láminas.
- 2026-11-26: lámina 10. Se quitan la etiqueta «Sin entrenamiento con datos» y la palabra «Prototipo» del pie.
- 2026-11-26: lámina 10. Se quita la línea «Hecho con» (las herramientas usadas siguen declaradas en este archivo).
- 2026-11-26: escala tipográfica única para las 10 láminas.
- 2026-11-26: lámina 7. Se quita la cifra «0 citas inventadas aceptadas»; quedan tres cifras en fila. Guion de la demo actualizado a los cinco pasos.
- 2026-11-26: lámina 7. Se quita «frente a semanas» (no es un dato medido).
- 2026-11-26: lámina 7 con las cifras de la prueba en vivo (prompt v1.4, 9 corridas por la interfaz): 26–45 s, −90 % de palabras, 89–100 % de citas, INFLESZ 42–44 → 57–67.
- 2026-11-26: lámina 7 con la segunda prueba en vivo, ya con el validador que acepta cifras del anexo certificado: 29–48 s, −90 %, 91–100 %, INFLESZ 42–44 → 57–68.
- 2026-11-26: presentación publicada por enlace junto al prototipo en Vercel (/presentacion).
- 2026-11-26: lámina 6. Control de «Paráfrasis imprecisa» redactado sin «Verde =».
- 2026-11-26: curación a Markdown (sin índice ni maquetación). El INFLESZ de la póliza se mide ahora sobre el texto limpio: 47–48 (antes 42–44, distorsionado por los cortes de línea del PDF y el índice). Lámina 7 actualizada.
- 2026-11-26: lámina 7. Enlace al video de la demo (OneDrive) y al prototipo en vivo.
- 2026-11-26: lámina 7. Resultados en cuatro tarjetas con cifra, qué mide y lectura sencilla; legibilidad separada de las palabras.
- 2026-11-26: lámina 7. Nuevo enlace del video de la demo (Demo_Pacifico_1.mp4).
- 2026-11-26: lámina 7. Video de la demo reproducible dentro de la lámina (mp4 publicado junto a la presentación).
