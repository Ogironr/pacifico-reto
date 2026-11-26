# Póliza Clara · app

Prototipo en Next.js 15 (App Router), React 19 y TypeScript. Visión general y enlaces en el [README principal](../README.md).

## Correr en local

```bash
cp .env.example .env          # completa el proveedor de IA (Azure OpenAI, OpenAI o Anthropic)
docker compose up -d --build  # http://localhost:3000
# o:
npm install && npm run dev
npm test                      # 41 pruebas, sin llamar al modelo
```

## Desplegar en Vercel

1. `npx vercel link` desde esta carpeta.
2. En Settings > Environment Variables: las del proveedor (p. ej. `AZURE_OPENAI_*`), `LLM_PROVIDER` y **`VALIDATION_SECRET`** (obligatorio en Vercel: 32+ caracteres aleatorios). Nunca con prefijo `NEXT_PUBLIC_`.
3. `npx vercel deploy --prod`.

Para publicar la presentación junto al prototipo: `npm run sync:presentacion` (copia `docs/presentacion/` a `public/presentacion/`).

## Estructura

| Ruta | Qué hace |
|---|---|
| `app/page.tsx` | Interfaz de los cinco pasos |
| `app/api/curate/route.ts` | Curación sin IA: clasificación, anonimización, Markdown y observaciones |
| `app/api/validate-source/route.ts` | Certificación de Legal: exige observaciones resueltas y firma la fuente con su anexo |
| `app/api/simplify/route.ts` | Generación (único lugar que usa la llave); verifica la firma antes de llamar al modelo |
| `app/api/extract/route.ts` | Texto de PDF con `unpdf` |
| `lib/markdown.ts` | Curación a Markdown: sin índice ni «Página N de M», con títulos |
| `lib/observaciones.ts` | Observaciones para Legal y el socio, y anexo de curación |
| `lib/validate.ts` | Validador determinístico de citas y cifras, y legibilidad INFLESZ |
| `lib/curate.ts`, `lib/anonimizar.ts`, `lib/validacion.ts` | Tipo de documento y secciones, datos personales, firma HMAC |
| `lib/llm.ts`, `lib/prompt.ts`, `lib/schema.ts`, `lib/guia.ts` | Proveedor de IA, prompt versionado, esquema y guías de tono |
| `components/ClientDoc.tsx`, `lib/plantillas.ts` | Documento del cliente y plantillas de socio |
| `public/samples/` | Pólizas públicas curadas y anonimizadas, y resultados precalculados |
| `scripts/` | Pruebas de punta a punta, prueba de corte y métricas |
