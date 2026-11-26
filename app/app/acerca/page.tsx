import Link from "next/link";
import { PROMPT_VERSION } from "@/lib/prompt";
import { modelLabel } from "@/lib/llm";

export const metadata = { title: "Cómo funciona · Póliza Clara" };
export const dynamic = "force-dynamic";

export default function Acerca() {
  const model = modelLabel();
  return (
    <>
      <div className="topbar">
        <div className="brand">📄 Póliza Clara <small>· cómo funciona</small></div>
        <Link href="/" className="small">← Volver al prototipo</Link>
      </div>
      <div className="wrap" style={{ maxWidth: 820 }}>
        <div className="stack">
          <h1>Cómo funciona</h1>
          <p className="muted">La IA redacta, la cláusula manda y Legal firma.</p>

          <div className="card stack">
            <h2>El flujo</h2>
            <ol>
              <li><b>Curación y análisis (código, sin IA).</b> Póliza pública, PDF con texto o texto pegado. Se clasifica el documento (el material comercial se rechaza), se anonimizan los datos personales, se convierte en Markdown limpio (sin índice ni «Página N de M», con capítulos y artículos como títulos), se revisan las secciones mínimas y se listan las <i>observaciones</i>: ambigüedades para Legal («y/o», remisiones, beneficios que chocan con una exclusión) y datos que faltan para el socio (plazos «XX», montos, entidad y canal).</li>
              <li><b>Certificación (Legal con el socio).</b> Cada observación se resuelve: Legal elige un criterio y el socio completa sus datos. Las respuestas se agregan como «anexo de curación» y Legal firma el texto completo (registro HMAC con la huella SHA-256). Sin firma no se genera nada.</li>
              <li><b>Generación simple (IA con la guía de Marketing).</b> El modelo configurado devuelve un JSON con un esquema fijo (qué cubre, qué no, montos, cómo reclamar, plazos, pagos, contactos y glosario), con la guía de tono aprobada. Cada ítem trae su <i>cita literal</i>, de la póliza o del anexo. Un validador sin IA busca cada cita y comprueba que cada cifra esté en ella.</li>
              <li><b>Aprobación (Legal, revisión humana).</b> Legal ve el resumen al lado de la póliza con la cita resaltada. Puede editar, descartar o confirmar manualmente. Mientras haya ítems sin verificar, no puede aprobar.</li>
              <li><b>Plantilla del socio (Diseño).</b> El contenido aprobado se acopla a la plantilla del socio y se exporta como HTML autocontenido, imprimible a PDF, con el revisor, la fecha, la guía, la plantilla y la huella de la fuente. Sin aprobación, todo sale como «BORRADOR». La difusión por canal (web, correo, WhatsApp) queda fuera de la demo.</li>
            </ol>
          </div>

          <div className="card stack">
            <h2>IA y herramientas usadas</h2>
            <ul>
              <li><b>Modelo en uso:</b> <code>{model}</code>, llamado solo desde el servidor (ruta <code>/api/simplify</code>) con salida estructurada estricta (JSON Schema) y temperatura 0. Prompt versión <code>{PROMPT_VERSION}</code>.</li>
              <li><b>Agnóstico al proveedor:</b> la misma app funciona con Azure OpenAI, OpenAI o Anthropic Claude, y se cambia con una variable de entorno. El rigor no depende del modelo: lo pone el validador.</li>
              <li><b>Validador:</b> TypeScript propio, sin IA, con pruebas automáticas que garantizan que una cita inventada nunca sale como verificada.</li>
              <li><b>App:</b> Next.js 15 (React 19), desplegable en Vercel o como contenedor Docker. Lectura de PDF con <code>unpdf</code>. Validación del JSON con <code>zod</code>.</li>
              <li><b>Construcción:</b> Claude Code como asistente de programación y equipo de agentes: un agente Product Owner para el brief y el backlog y otro de QA para verificar los criterios de aceptación.</li>
            </ul>
          </div>

          <div className="card stack">
            <h2>Seguridad y datos</h2>
            <ul>
              <li>La llave de API está solo en una variable de entorno del servidor: nunca llega al navegador.</li>
              <li>Hay un límite de solicitudes por IP y un código de acceso opcional para la URL pública.</li>
              <li>No se guarda nada: ni la póliza ni el resumen se almacenan en el servidor. Las pólizas de ejemplo son públicas, y los datos personales se reemplazan antes de llamar al modelo. Las guías de tono y las plantillas de socio son listas cerradas: el servidor solo acepta una guía por su identificador.</li>
            </ul>
          </div>

          <div className="card stack">
            <h2>Límites conocidos (honestidad primero)</h2>
            <ul>
              <li><b>Verde significa «la cita existe literalmente en la póliza»</b>, no «la frase es jurídicamente correcta». Que la paráfrasis sea fiel lo garantiza la revisión de Legal; un segundo modelo como juez está en el roadmap.</li>
              <li>La cobertura de artículos es heurística: detecta encabezados del tipo «Artículo N» o «Cláusula N».</li>
              <li>No procesa PDFs escaneados (no hay OCR) ni guarda versiones o auditoría de forma persistente. Ambas cosas están en la fase 2.</li>
              <li>El índice INFLESZ es una aproximación automática de la legibilidad, no reemplaza pruebas con clientes reales.</li>
            </ul>
          </div>
        </div>
      </div>
    </>
  );
}
