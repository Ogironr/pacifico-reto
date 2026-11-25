# Póliza Clara: Backlog del prototipo
Última actualización: 2026-11-25
Contexto: ver `brief.md` y el estado de calidad en `qa-report.md`. Lo construye 1 persona con IA. **Entrega el 26-nov-2026 a las 18:00 y el código se congela el 26-nov a las 11:00.**
Stack: Next.js y LLM agnóstico al proveedor (hoy Azure OpenAI gpt-4.1-mini) llamado desde el servidor. Corre en local; Vercel está pendiente. Las decisiones técnicas internas son de quien implementa.

**Tesis que la demo debe probar (actualizada):** *solo una fuente curada y validada por Legal alimenta al agente, y desde ella se obtiene un resumen claro en minutos, con cada afirmación anclada a una cita verificada y aprobada por una persona.* Lo primero ataca el dolor 2 y lo segundo el dolor 1.

**Regla de recorte:** del pipeline entra al prototipo solo lo que se ve en la demo y cambia una decisión: rechazar una fuente, redactar PII, bloquear la generación. Todo el flujo organizacional (RACI, SLAs, diff, auditoría) va en láminas.

---

## Hecho (ronda 1, según `qa-report.md`)
- [x] M2 Pegar texto · M3 Generación estructurada · M4 Validador de citas y cifras · M5 Vista para el cliente · M6 Revisión lado a lado · M7 Exportar HTML. Pasan con las observaciones B1 a B14 del QA.
- [x] S1 PDF con texto · S2 Métricas · S3 /acerca · S4 Precalculado (parcial) · C1 Color de marca (parcial).
- [~] M1 Pólizas de ejemplo: **queda reemplazado por M14** (pólizas reales). Las ficticias salen del selector, lo que cierra B10.

## Must (ronda 2, en orden de construcción)

- [ ] **M8. Despliegue en Vercel, temprano.** Desplegar hoy la versión actual para quitar riesgo, y volver a desplegar al final.
  - CA: hay una URL pública funcionando, con la llave solo en una variable de entorno del servidor. Se verificó en las DevTools de la URL pública que ni el nombre ni el valor de la llave aparecen.
  - CA: `ACCESS_CODE` está definido (B13 del QA).
  - CA: se probó desde otro dispositivo o red antes del 26-nov a las 11:00.
  - CA: si Vercel falla antes del 26-nov a las 09:00, el plan B es Docker o `next dev` local para la demo, y se declara así.

- [ ] **M9. Curación a Markdown con ID por cláusula** de los 3 PDFs de `docs/polizas/`. Puede ser un script que deja el resultado versionado en el repo.
  - CA: hay un `.md` por documento, con títulos por sección y un ID estable por artículo o cláusula (por ejemplo `art-5.1`).
  - CA: hay un chequeo automático de completitud textual. Cada numeral de artículo detectado en el texto del PDF existe como ID en el `.md`, y se registran el número de páginas de origen y la cantidad de palabras de origen frente a las del `.md`.
  - CA: en la UI se puede ver el `.md` curado de cada fuente.

- [ ] **M10. Clasificación del tipo de documento.**
  - CA: el resultado es exactamente CELU = paquete contractual, VIAJERO = condicionado y tarjeta = **material comercial (rechazado como fuente)**.
  - CA: el motivo se muestra con su evidencia textual (por ejemplo, la frase "Priman los términos y condiciones establecidos en la póliza").
  - CA: una fuente clasificada como comercial no se puede validar ni generar.

- [ ] **M11. Redacción de datos personales antes del LLM.**
  - CA: se detectan y reemplazan nombres de personas naturales, DNI, correo, teléfono, dirección y N° de póliza o certificado por marcadores (`[NOMBRE]`, `[DNI]`, etc.).
  - CA (prueba): el nombre de la persona que aparece en la carta de CELU **no aparece** ni en el `.md` curado, ni en el payload enviado al LLM, ni en los precalculados (0 coincidencias).
  - CA: la UI lista las redacciones hechas para que el revisor las confirme.
  - CA: el texto pegado o subido pasa por el mismo detector antes de llamar al LLM.

- [ ] **M12. Checklist de completitud por fuente.** Verifica coberturas, exclusiones, procedimiento de siniestro, plazos, montos y deducibles, contactos o canales de reclamo, y definiciones.
  - CA: cada elemento aparece como presente, con enlace al ID de cláusula donde se encontró, o como faltante.
  - CA: tarjeta muestra faltantes. Si CELU o VIAJERO tienen faltantes, aparecen visibles y no ocultos.

- [ ] **M13. Catálogo con estados y Gate 1 "Fuente validada por Legal".**
  - CA: la vista Biblioteca lista las 3 fuentes con producto, versión o fecha (si figura en el texto), código SBS (si figura; si no, "no identificado"), socio, owner, hash corto y estado (`Recibido → Curado → Fuente validada`, o `Rechazado`).
  - CA: el botón "Validar fuente (Legal)" pide nombre y registra la fecha y hora. Está **deshabilitado** si el tipo es comercial, si hay PII sin confirmar o si hay faltantes del checklist sin una justificación escrita.
  - CA: "Generar resumen" está deshabilitado para **toda** fuente que no esté en "Fuente validada", sea del catálogo, pegada o subida.
  - CA: el pie del HTML exportado incluye el linaje: hash de la fuente, quién la validó y cuándo, versión de prompt y modelo, y quién aprobó el resumen y cuándo.
  - CA: la UI indica que los estados son una **simulación local** (sin persistencia).

- [ ] **M14. Precalculados de las pólizas reales.** Reemplazan a los ficticios.
  - CA: CELU y VIAJERO tienen un resultado precalculado generado **desde el `.md` curado y sin PII**, cargable con un clic y rotulado "precalculado".
  - CA: las pólizas ficticias ya no aparecen en el selector.
  - CA: el % de citas verificadas de cada una está registrado para la lámina de métricas.

- [ ] **M15. Correcciones de QA visibles en la demo.**
  - CA (B3): la UI, `/acerca` y el pie declaran el proveedor y modelo realmente usados (Azure OpenAI gpt-4.1-mini) y no "Claude" como motor. `/acerca` no dice "desplegada en Vercel" hasta que lo esté, y el borrador no dice "revisado por Legal".
  - CA (B1): en las 2 pólizas reales, el 100 % de los ítems con cita verificada se resalta y desplaza al hacer clic.

## Should (si quedan horas antes del congelamiento)
- [ ] **S5. Gate aplicado en el servidor.** `/api/simplify` rechaza texto cuyo hash no corresponda a una fuente marcada como validada en la sesión. Con esto el gate deja de ser solo de la UI.
- [ ] **S6. Salida de emergencia en la demo (B2).** Hay un botón "Cancelar y usar precalculado" visible mientras se genera, y un timeout del lado del cliente a los 60 s.
- [ ] **S7. Marca de agua BORRADOR en cada página impresa (B4).** Se verifica imprimiendo a PDF en un navegador real.
- [ ] **S8. Verificación a 375 px y de la impresión real**, ambas pendientes en el QA.

## Could
- [ ] **C5. Tensión comercial frente a contrato.** En una fuente comercial, se marcan los términos que aparecen a la vez como beneficio y como exclusión (por ejemplo "fraude"), con el rótulo "Tensión a revisar por Legal". Solo es una heurística y no debe presentarse como error.
- [ ] **C6. Citas genéricas cortas (B5).** Se sube el mínimo de longitud de la cita o se exige que la cita no sea solo un encabezado.
- [ ] C2 (conteo de exclusiones omitidas), B6 y B7 (falsos positivos de cifras), B11 (Fernández-Huerta).

## Won't (esta ronda; van en la arquitectura o el roadmap de las láminas)
- **Diff por cláusula entre versiones y re-revisión parcial:** es la lámina de roadmap.
- **Flujo multiusuario con roles reales, revisión paralela Legal ∥ Marketing, SLAs y notificaciones:** lámina de gobierno (RACI).
- **Persistencia, log de auditoría y retención.**
- **Integración con el gestor documental o el condicionado maestro en Word, y con el registro SBS.**
- **Plantillas por socio administrables** (más allá de C1).
- **Reparar el build de Docker (B0):** solo si Vercel falla (ver M8).
- OCR, chat con el cliente y multi-idioma.

---

## Definición de terminado
- En la URL pública: Biblioteca → tarjeta rechazada con su motivo → CELU con PII redactada y checklist → Legal valida → generar o precalculado → revisión → aprobar → exportar con linaje.
- La prueba de PII (M11) da 0 coincidencias y la prueba de cita inventada sigue en 100 %.
- `npm test` y `tsc` en verde.
- Guion de demo de 6 minutos ensayado contra la URL pública.

## Plan y línea de corte
| Cuándo | Qué |
|---|---|
| 25-nov, primeras horas | M8 (despliegue temprano) y M15 |
| 25-nov | M9, M10, M11, M12 y M13 |
| 25-nov, noche | M14, nuevo despliegue y prueba de punta a punta |
| **Corte 25-nov 22:00** | Si M9 a M13 no están completos, el plan B es mostrar la curación como **artefacto precalculado de solo lectura** (`.md` más un JSON con tipo, PII y checklist), con el Gate 1 funcionando igual. Lo que no se negocia es que el rechazo de tarjeta, la redacción de PII y el gate se vean |
| 26-nov hasta las 11:00 | S5 a S8 si hay margen; congelamiento del código |
| 26-nov 11:00 a 18:00 | Láminas, ensayo y verificación final de la URL. Sin código salvo bugs bloqueantes |

## Preguntas abiertas
- ¿Se pueden mostrar públicamente los documentos reales? Ver `brief.md` §13. La demo no debe mostrar el nombre de la persona de CELU en ninguna pantalla.
- ¿Se consigue la póliza completa de tarjeta? Si llega, entra como cuarta fuente válida (sin cambios de alcance).

## Registro de cambios
- 2026-11-24: Backlog inicial (M1–M8, S1–S4, C1–C4).
- 2026-11-25: Redefinición hacia un pipeline gobernado. Se agregan M9–M14 (curación a Markdown, tipo de documento, PII, completitud, catálogo con Gate 1 y precalculados reales) y M15 (B1 y B3 del QA). M1 queda reemplazado. M8 se adelanta para quitar riesgo. Diff, RACI operativo, auditoría y SLAs pasan a Won't (solo láminas).
