import { SECCIONES, SECCION_TITULO, type Resumen } from "@/lib/schema";
import type { ReviewItem } from "@/lib/types";
import { Icon, type IconName } from "@/components/Icon";

export interface Partner {
  nombre: string;
  color: string;
  logo: string | null; // data URL
  /** paso 5: plantilla de Diseño (si no hay, se usa el estilo por defecto) */
  fuente?: string;
  radio?: number;
  cabecera?: "solida" | "clara";
  plantilla?: { nombre: string; aprobadaPor: string };
}

export interface Approval {
  revisor: string;
  fecha: string;
}

// CSS autocontenido: se usa en pantalla y se incrusta en el HTML exportado.
export const DOC_CSS = `
.pc-doc{--brand:#0b5cad;max-width:760px;margin:0 auto;background:#fff;color:#16202c;font:16px/1.55 var(--font,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif);border:1px solid #e2e6ec;border-radius:var(--radius,12px);overflow:hidden;position:relative}
.pc-doc.clara .pc-head{background:#fff;color:#16202c;border-bottom:5px solid var(--brand)}
.pc-doc.clara .pc-head h1{color:var(--brand)}
.pc-doc .pc-key{border-radius:var(--radius,10px)}
.pc-doc *{box-sizing:border-box}
.pc-head{background:var(--brand);color:#fff;padding:22px 24px}
.pc-head .pc-partner{display:flex;align-items:center;gap:10px;font-size:13px;opacity:.95;margin-bottom:10px}
.pc-head img{height:28px;max-width:120px;object-fit:contain;background:#fff;border-radius:6px;padding:2px 6px}
.pc-head h1{margin:0 0 6px;font-size:24px;line-height:1.2;letter-spacing:-.01em;color:#fff}
.pc-head p{margin:0;font-size:16px;opacity:.95}
.pc-facts{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:1px;background:#e2e6ec;border-bottom:1px solid #e2e6ec}
.pc-facts div{background:#fff;padding:10px 16px;font-size:13px}
.pc-facts b{display:block;font-size:14px;color:#16202c}
.pc-facts span{color:#5b6878}
.pc-body{padding:8px 24px 20px}
.pc-key{background:#fff8e6;border:1px solid #f5dfa6;border-radius:10px;padding:12px 16px;margin:16px 0}
.pc-key h2{font-size:15px;margin:0 0 6px}
.pc-key ul{margin:0;padding-left:20px}
.pc-sec{margin-top:22px}
.pc-sec>h2{font-size:18px;margin:0 0 10px;padding-bottom:6px;border-bottom:2px solid var(--brand);display:flex;gap:8px;align-items:center}
.pc-item{padding:10px 0;border-bottom:1px solid #eef1f5}
.pc-item:last-child{border-bottom:none}
.pc-item h3{font-size:15.5px;margin:0 0 2px;display:flex;gap:8px;align-items:baseline;flex-wrap:wrap}
.pc-item p{margin:0}
.pc-steps{counter-reset:s;list-style:none;padding:0;margin:0}
.pc-steps>li{counter-increment:s;position:relative;padding:10px 0 10px 40px;border-bottom:1px solid #eef1f5}
.pc-steps>li:before{content:counter(s);position:absolute;left:0;top:10px;width:28px;height:28px;border-radius:50%;background:var(--brand);color:#fff;font-weight:700;display:flex;align-items:center;justify-content:center;font-size:14px}
.pc-steps h3{font-size:15.5px;margin:0 0 2px}
.pc-alta{font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.04em;color:#9a5b00;background:#fff3dc;padding:1px 6px;border-radius:4px}
.pc-v{font-size:11px;font-weight:600;padding:1px 6px;border-radius:4px}
.pc-v.ok{color:#137a3f;background:#e6f4ec}
.pc-v.no{color:#b42318;background:#fdeceb}
.pc-item details,.pc-steps details{margin-top:4px;font-size:13px;color:#5b6878}
.pc-item summary,.pc-steps summary{cursor:pointer;color:var(--brand);font-weight:600}
.pc-item blockquote,.pc-steps blockquote{margin:6px 0 0;padding:6px 10px;border-left:3px solid #d3d9e1;background:#f8f9fb;font-style:italic}
.pc-foot{background:#f6f7f9;border-top:1px solid #e2e6ec;padding:14px 24px;font-size:12.5px;color:#5b6878}
.pc-foot p{margin:4px 0}
.pc-disclaimer{font-weight:600;color:#16202c}
.pc-wm{position:absolute;inset:0;pointer-events:none;display:flex;align-items:center;justify-content:center;font-size:56px;font-weight:800;color:rgba(180,35,24,.10);transform:rotate(-25deg);letter-spacing:.05em;text-align:center}
@media (max-width:480px){.pc-head{padding:18px 16px}.pc-body{padding:6px 16px 16px}.pc-foot{padding:12px 16px}.pc-head h1{font-size:21px}}
@media print{.pc-wm{position:fixed}.pc-doc{border:none;border-radius:0}.pc-item details,.pc-steps details{display:block}.pc-item details>blockquote,.pc-steps details>blockquote{display:block}}
`;

export function ClientDoc({
  resumen,
  items,
  partner,
  approval,
  sourceHash,
  modelo,
  fuente,
  guia,
  showBadges = true,
}: {
  resumen: Resumen;
  items: ReviewItem[];
  partner: Partner;
  approval: Approval | null;
  sourceHash: string;
  modelo: string;
  /** candado 3: validación de la fuente por Legal */
  fuente?: { revisor: string; fecha: string; huella: string; observacion?: string };
  /** paso 3: guía de tono de Marketing */
  guia?: { nombre: string; aprobadaPor: string };
  showBadges?: boolean;
}) {
  const visibles = items.filter((i) => i.estado !== "descartado");
  const clave = visibles.filter((i) => i.importancia === "alta").slice(0, 5);
  const p = resumen.producto;

  return (
    <div
      className={"pc-doc" + (partner.cabecera === "clara" ? " clara" : "")}
      style={{
        ["--brand" as string]: partner.color,
        ...(partner.fuente ? { ["--font" as string]: partner.fuente } : {}),
        ...(partner.radio != null ? { ["--radius" as string]: `${partner.radio}px` } : {}),
      }}
    >
      {!approval && <div className="pc-wm">BORRADOR<br />NO PUBLICAR</div>}
      <div className="pc-head">
        <div className="pc-partner">
          {partner.logo && <img src={partner.logo} alt="" />}
          <span>
            Seguro ofrecido junto con {partner.nombre || p.socio_comercial} · Emitido por {p.aseguradora}
          </span>
        </div>
        <h1>{p.nombre}</h1>
        <p>{resumen.en_una_frase}</p>
      </div>
      <div className="pc-facts">
        <div><span>Póliza N°</span><b>{p.numero_poliza}</b></div>
        <div><span>Vigencia</span><b>{p.vigencia}</b></div>
        <div><span>Costo</span><b>{p.prima}</b></div>
      </div>
      <div className="pc-body">
        {clave.length > 0 && (
          <div className="pc-key">
            <h2><Icon name="alert" size={18} /> Lo más importante</h2>
            <ul>{clave.map((i) => <li key={i.id}><b>{i.titulo}:</b> {i.texto_claro}</li>)}</ul>
          </div>
        )}
        {SECCIONES.map((sec) => {
          const list = visibles.filter((i) => i.seccion === sec);
          if (list.length === 0) return null;
          const { titulo, icono } = SECCION_TITULO[sec];
          const Body = (i: ReviewItem) => (
            <>
              <h3>
                {i.titulo}
                {i.importancia === "alta" && <span className="pc-alta">Importante</span>}
                {showBadges && (
                  <span className={"pc-v " + (i.v.cita === "verificada" && i.v.cifrasSinRespaldo.length === 0 ? "ok" : "no")}>
                    {i.v.cita === "verificada" && i.v.cifrasSinRespaldo.length === 0 ? "✓ respaldado" : "✗ sin verificar"}
                  </span>
                )}
              </h3>
              <p>{i.texto_claro}</p>
              <details>
                <summary>Lo que dice tu póliza ({i.referencia})</summary>
                <blockquote>“{i.cita_literal}”</blockquote>
              </details>
            </>
          );
          return (
            <section className="pc-sec" key={sec}>
              <h2><Icon name={icono as IconName} size={20} />{titulo}</h2>
              {sec === "como_reclamar" ? (
                <ol className="pc-steps">{list.map((i) => <li key={i.id}>{Body(i)}</li>)}</ol>
              ) : (
                list.map((i) => <div className="pc-item" key={i.id}>{Body(i)}</div>)
              )}
            </section>
          );
        })}
      </div>
      <div className="pc-foot">
        <p className="pc-disclaimer">
          Este resumen no reemplaza tu póliza; en caso de diferencia prevalecen sus condiciones generales y particulares.
        </p>
        <p>
          {p.nombre} · Póliza N° {p.numero_poliza} ·{" "}
          {approval
            ? `Aprobado por ${approval.revisor} (Legal) el ${approval.fecha}.`
            : "Borrador pendiente de aprobación de Legal."}
        </p>
        <p>
          Generado con asistencia de IA ({modelo}){approval ? " y revisado por Legal" : "; pendiente de revisión de Legal"}.
          {fuente
            ? ` Fuente validada por ${fuente.revisor} el ${new Date(fuente.fecha).toLocaleDateString("es-PE", { dateStyle: "long" })}.`
            : ""}{" "}
          Huella del documento fuente (SHA-256): {sourceHash.slice(0, 16)}…
        </p>
        {(guia || partner.plantilla) && (
          <p>
            {guia ? `Guía de tono «${guia.nombre}» (${guia.aprobadaPor}). ` : ""}
            {partner.plantilla ? `Plantilla «${partner.plantilla.nombre}» (${partner.plantilla.aprobadaPor}).` : ""}
          </p>
        )}
      </div>
    </div>
  );
}
