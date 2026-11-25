# Póliza Clara (prototipo)

Convierte una póliza de seguro embebido en un resumen claro para el cliente. Cada frase queda anclada a una cita literal de la póliza. Un validador sin IA comprueba las citas y Legal aprueba antes de publicar.

## Correr en local
```bash
npm install
cp .env.example .env.local   # y coloca tu ANTHROPIC_API_KEY
npm run dev                  # http://localhost:3000
npm test                     # pruebas del validador
```

## Desplegar en Vercel
1. `npx vercel` (o importa la carpeta `app/` desde GitHub en vercel.com).
2. En Settings > Environment Variables agrega `ANTHROPIC_API_KEY` y, de forma opcional, `ACCESS_CODE`. Nunca uses el prefijo `NEXT_PUBLIC_`.
3. `npx vercel --prod`.

## Estructura
- `app/api/simplify/route.ts`: llamada a Claude con salida estructurada y streaming. Es lo único que usa la llave.
- `app/api/extract/route.ts`: extracción de texto de PDF.
- `lib/validate.ts`: validador determinístico de citas y cifras, más la legibilidad INFLESZ.
- `lib/prompt.ts` y `lib/schema.ts`: prompt versionado y esquema JSON.
- `components/ClientDoc.tsx`: documento para el cliente, que también se exporta como HTML autocontenido.
- `public/samples/`: pólizas ficticias (y resultados precalculados `*.json` para la demo).
