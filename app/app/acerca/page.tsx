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
              <li><b>Entrada.</b> Póliza de ejemplo, PDF con texto o texto pegado. El PDF se convierte a texto en el servidor.</li>
              <li><b>Redacción con IA.</b> Claude lee la póliza completa y devuelve un JSON con un esquema fijo: qué cubre, qué no cubre, montos, cómo reclamar, plazos, pagos, contactos y glosario. Cada ítem trae su <i>cita literal</i> y la referencia del artículo.</li>
              <li><b>Validación sin IA.</b> Un código determinístico busca cada cita en la póliza (tolera solo saltos de línea, mayúsculas, tildes y comillas) y comprueba que cada cifra del texto claro esté en su cita. También mide cuántos artículos quedaron reflejados y la legibilidad (INFLESZ).</li>
              <li><b>Revisión humana.</b> Legal ve el resumen al lado de la póliza con la cita resaltada. Puede editar, descartar o confirmar manualmente. Mientras haya ítems sin verificar, no puede aprobar.</li>
              <li><b>Publicación.</b> Se genera un HTML autocontenido con la marca del socio, imprimible a PDF. Lleva el nombre del revisor, la fecha y la huella SHA-256 de la póliza fuente. Sin aprobación, todo lo exportado sale como «BORRADOR».</li>
            </ol>
          </div>

          <div className="card stack">
            <h2>IA y herramientas usadas</h2>
            <ul>
              <li><b>Modelo en uso:</b> <code>{model}</code>, llamado solo desde el servidor (ruta <code>/api/simplify</code>) con salida estructurada estricta (JSON Schema) y temperatura 0. Prompt versión <code>{PROMPT_VERSION}</code>.</li>
              <li><b>Agnóstico al proveedor:</b> la misma app funciona con Azure OpenAI, OpenAI o Anthropic Claude, y se cambia con una variable de entorno. El rigor no depende del modelo: lo pone el validador.</li>
              <li><b>Validador:</b> TypeScript propio, sin IA, con pruebas automáticas que garantizan que una cita inventada nunca sale como verificada.</li>
              <li><b>App:</b> Next.js 15 (React 19), desplegable en Vercel o como contenedor Docker. Lectura de PDF con <code>unpdf</code>. Validación del JSON con <code>zod</code>.</li>
              <li><b>Construcción:</b> Claude Code como asistente de programación y equipo de agentes: un agente Product Owner para el brief y el backlog, otro para las pólizas de ejemplo ficticias y otro de QA para verificar los criterios de aceptación.</li>
            </ul>
          </div>

          <div className="card stack">
            <h2>Seguridad y datos</h2>
            <ul>
              <li>La llave de API está solo en una variable de entorno del servidor: nunca llega al navegador.</li>
              <li>Hay un límite de solicitudes por IP y un código de acceso opcional para la URL pública.</li>
              <li>No se guarda nada: ni la póliza ni el resumen se almacenan en el servidor. Las pólizas de ejemplo son ficticias.</li>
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
