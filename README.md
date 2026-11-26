# Póliza Clara

Convierte una póliza de seguro embebido (20–40 páginas legales) en un resumen que el cliente entiende, **sin perder rigor legal**: primero se certifica la fuente, después la IA interpreta. Cada frase del resumen queda anclada a una cita literal de la póliza, un validador sin IA la comprueba y Legal aprueba antes de publicar.

| | Enlace |
|---|---|
| Prototipo en vivo | https://poliza-clara-five.vercel.app |
| Presentación (10 láminas) | https://poliza-clara-five.vercel.app/presentacion |
| Video de la demo | Dentro de la lámina 7 de la presentación |

## Cómo probarlo en 2 minutos

1. Abre el prototipo y elige **«Protección de Tarjeta Plus · condicionado»** (póliza pública de Pacífico Seguros).
2. **Curación:** la póliza se limpia a Markdown, se anonimiza y aparecen 7 observaciones (ambigüedades para Legal y datos que faltan del socio).
3. **Certificación:** pulsa «Completar con respuestas de ejemplo», escribe un nombre de revisor y «Certificar fuente».
4. **Generación:** elige la guía de tono y genera (30–50 s) o usa el resultado precalculado.
5. **Aprobación y plantilla:** revisa las citas al lado de la póliza, aprueba y cambia la plantilla del socio.

## Los cinco pasos

| Paso | Responsable | Qué hace |
|---|---|---|
| 1 · Curación y análisis | Código (+ IA a escala) | Clasifica el documento, anonimiza datos personales, lo convierte en Markdown limpio y lista observaciones |
| 2 · Certificación | Legal + socio | Resuelve cada observación; las respuestas se firman con la fuente como «anexo de curación» (HMAC + huella SHA-256) |
| 3 · Generación | IA + Marketing | El modelo redacta con la guía de tono aprobada; cada frase trae su cita; un validador sin IA comprueba citas y cifras |
| 4 · Aprobación | Legal | Revisión humana; nada se publica con citas sin verificar |
| 5 · Plantilla | Diseño | El contenido aprobado se acopla a la plantilla de cada socio |

## Correr en local

Requisitos: Node 22+ (o Docker) y una llave de Azure OpenAI, OpenAI o Anthropic.

```bash
cd app
cp .env.example .env          # completa las variables del proveedor elegido
docker compose up -d --build  # http://localhost:3000
# o sin Docker:
npm install && npm run dev
```

Pruebas (sin llamar al modelo):

```bash
cd app
npm test                                   # 41 pruebas: validador, curación, Markdown, anonimización, firma
node scripts/e2e-curacion.mjs <carpeta-pdf> # candados de punta a punta contra la app corriendo
```

## Estructura

- `app/` — prototipo (Next.js 15, React 19, TypeScript). Detalle en [`app/README.md`](app/README.md).
- `docs/presentacion/` — presentación (`poliza-clara.html`) y su contenido fuente (`contenido-laminas.md`).
- `docs/metricas-prototipo.md` — todas las cifras medidas y cómo reproducirlas.
- `docs/analisis-polizas.md` — análisis de las tres pólizas públicas.
- `docs/brief.md`, `docs/backlog.md` — brief y backlog de producto.

## Seguridad y datos

- Las llaves de API viven solo en variables de entorno del servidor; ninguna llega al navegador ni está en este repositorio.
- Los datos personales se reemplazan antes de cualquier llamada al modelo.
- El servidor solo acepta guías de tono por su identificador (no se puede inyectar texto en las instrucciones del modelo).
- Las pólizas originales en PDF no se publican; en `app/public/samples/` está su texto ya curado y anonimizado.

## IA usada

- **Motor del prototipo:** Azure OpenAI `gpt-4.1-mini`, temperatura 0, salida estructurada estricta. El proveedor es configurable (`LLM_PROVIDER`).
- **Construcción:** Claude Code como asistente de programación, con agentes de producto y QA.
