"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import Link from "next/link";
import { ClientDoc, DOC_CSS, type Approval, type Partner } from "@/components/ClientDoc";
import { Icon, type IconName } from "@/components/Icon";
import { SECCIONES, SECCION_TITULO, type Resumen } from "@/lib/schema";
import { indexSource, validateItem, findClauses, readability, anchorToSource } from "@/lib/validate";
import { clasificarDocumento, detectarTensiones, checklistSecciones } from "@/lib/curate";
import { anonimizar, ETIQUETA_DATO, type Anonimizacion, type TipoDato } from "@/lib/anonimizar";
import { isBlocking, type Meta, type ReviewItem } from "@/lib/types";
import { detectarObservaciones, faltantes, resolucionesDemo, type Observacion, type Resoluciones } from "@/lib/observaciones";
import { GUIAS, guiaPorId } from "@/lib/guia";
import { PLANTILLAS, plantillaPorId } from "@/lib/plantillas";
import { aMarkdown } from "@/lib/markdown";

const MAX_CHARS = 150_000;

// Pólizas públicas, ya curadas y anonimizadas (los PDF originales no se publican).
// "pre": tiene resultado precalculado (primera corrida de la prueba de corte, sin seleccionar).
const SAMPLES = [
  { id: "celu", label: "Celu Seguro · paquete contractual", plantilla: "tienda", pre: true },
  { id: "viajero", label: "Viajero Seguro · condicionado", plantilla: "aerolinea", pre: true },
  { id: "tarjeta-plus", label: "Protección de Tarjeta Plus · condicionado", plantilla: "banco", pre: true },
  { id: "tarjeta-ficha", label: "Ficha comercial de tarjeta · se rechaza", plantilla: "banco", pre: false },
];

type Step = "input" | "loading" | "result";

function ss(key: string, value?: string): string | null {
  try {
    if (value === undefined) return sessionStorage.getItem(key);
    sessionStorage.setItem(key, value);
  } catch {}
  return null;
}

async function sha256(text: string): Promise<string> {
  try {
    const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
    return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
  } catch {
    return "no-disponible";
  }
}

export default function Home() {
  const [step, setStep] = useState<Step>("input");
  const [source, setSource] = useState("");
  const [sampleId, setSampleId] = useState<string | null>(null);
  // Paso 3: guía de tono de Marketing (solo guías aprobadas, por id)
  const [guiaId, setGuiaId] = useState(GUIAS[0].id);
  const guia = guiaPorId(guiaId);
  // Paso 5: plantilla del socio (Diseño) o personalizada
  const [plantillaId, setPlantillaId] = useState<string>("personalizada");
  const [partner, setPartner] = useState<Partner>({ nombre: "", color: "#0b5cad", logo: null });
  function aplicarPlantilla(id: string) {
    setPlantillaId(id);
    const p = plantillaPorId(id);
    if (p) setPartner((x) => ({ ...x, nombre: p.socio, color: p.color, fuente: p.fuente, radio: p.radio, cabecera: p.cabecera, plantilla: { nombre: p.socio, aprobadaPor: p.aprobadaPor } }));
    else setPartner((x) => ({ nombre: x.nombre, color: x.color, logo: x.logo }));
  }
  // Paso 2: respuestas de Legal y del socio a las observaciones
  const [resol, setResol] = useState<Resoluciones>({});
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [accessCode, setAccessCode] = useState("");
  const [needCode, setNeedCode] = useState(false);

  const [resumen, setResumen] = useState<Resumen | null>(null);
  const [meta, setMeta] = useState<Meta | null>(null);
  const [items, setItems] = useState<ReviewItem[]>([]);
  const [hash, setHash] = useState("");
  const [tab, setTab] = useState<"cliente" | "legal">("legal");
  const [sel, setSel] = useState<string | null>(null);
  const [revisor, setRevisor] = useState("");
  const [approval, setApproval] = useState<Approval | null>(null);
  const [onlyIssues, setOnlyIssues] = useState(false);
  const [pdfInfo, setPdfInfo] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    setAccessCode(ss("pc-code") ?? "");
  }, []);

  const fuente = useMemo(() => indexSource(source), [source]);

  // Candado 2: anonimización. Se aplica al cargar (PDF o ejemplo) y otra vez antes de generar,
  // de modo que el texto que se valida es exactamente el que recibió el modelo.
  const [anon, setAnon] = useState<Pick<Anonimizacion, "total" | "reemplazos"> | null>(null);
  // Candado 3: validación de la fuente por Legal (registro firmado por el servidor)
  const [revisorFuente, setRevisorFuente] = useState("");
  const [validacion, setValidacion] = useState<{ huella: string; revisor: string; fecha: string; observacion: string; firma: string; texto: string } | null>(null);
  const [validando, setValidando] = useState(false);
  const fuenteValida = !!validacion && validacion.texto === source;
  const conPrecalculado = !!SAMPLES.find((s) => s.id === sampleId)?.pre;

  async function validarFuente() {
    setError(null);
    setValidando(true);
    try {
      const r = await fetch("/api/validate-source", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: source, revisor: revisorFuente, confirmaFaltantes, resoluciones: resol }),
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error ?? `Error ${r.status}`);
      setSource(j.texto);
      setValidacion({ ...j.validacion, texto: j.texto });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setValidando(false);
    }
  }

  // Fuente certificada en Markdown: el texto exacto que firmó Legal (con su anexo) y la constancia.
  function descargarFuente() {
    if (!validacion) return;
    const constancia = [
      "---",
      `certificado_por: "${validacion.revisor}"`,
      `fecha: "${validacion.fecha}"`,
      `huella_sha256: "${validacion.huella}"`,
      validacion.observacion ? `constancia: "${validacion.observacion.replace(/"/g, "'")}"` : "",
      "---",
      "",
    ].filter((l, k) => l || k === 6).join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([constancia + validacion.texto + "\n"], { type: "text/markdown" }));
    a.download = `fuente-certificada-${validacion.huella.slice(0, 12)}.md`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
  }

  function cargarTexto(raw: string) {
    // Curación: datos personales fuera y documento en Markdown limpio (sin índice ni maquetación).
    const a = anonimizar(raw);
    setSource(aMarkdown(a.texto).trimEnd());
    setAnon({ total: a.total, reemplazos: a.reemplazos });
    setResol({});
    setValidacion(null);
    setConfirmaFaltantes(false);
  }

  // Candado 1: curación de la fuente (determinística, se recalcula al cambiar el texto)
  const curacion = useMemo(() => {
    if (source.trim().length < 500) return null;
    return {
      clasif: clasificarDocumento(source),
      tensiones: detectarTensiones(source),
      checklist: checklistSecciones(source),
      observaciones: detectarObservaciones(source),
    };
  }, [source]);
  // Candado 4: si faltan secciones críticas, Legal debe confirmarlo explícitamente
  const [confirmaFaltantes, setConfirmaFaltantes] = useState(false);

  // ---------- Entrada ----------
  async function loadSample(id: string) {
    setError(null);
    const s = SAMPLES.find((x) => x.id === id)!;
    const r = await fetch(`/samples/${id}.txt`);
    if (!r.ok) return setError("No se pudo cargar la póliza de ejemplo.");
    cargarTexto(await r.text());
    setSampleId(id);
    setPdfInfo(null);
    aplicarPlantilla(s.plantilla);
  }

  async function onPdf(file: File) {
    setError(null);
    setPdfInfo("Extrayendo texto del PDF…");
    const fd = new FormData();
    fd.append("file", file);
    const r = await fetch("/api/extract", { method: "POST", body: fd });
    const j = await r.json().catch(() => ({ error: "Error leyendo el PDF." }));
    if (!r.ok) {
      setPdfInfo(null);
      return setError(j.error);
    }
    cargarTexto(j.text);
    setSampleId(null);
    setPdfInfo(`${file.name}: ${j.pages} páginas, ${j.text.length.toLocaleString("es-PE")} caracteres extraídos${j.truncated ? " (recortado al límite)" : ""}. Revisa el texto antes de generar.`);
  }

  function onLogo(file: File) {
    const reader = new FileReader();
    reader.onload = () => setPartner((p) => ({ ...p, logo: String(reader.result) }));
    reader.readAsDataURL(file);
  }

  // ---------- Resultado ----------
  function buildItems(r: Resumen, src: string): ReviewItem[] {
    const idx = indexSource(src);
    const order = (s: string) => SECCIONES.indexOf(s as (typeof SECCIONES)[number]);
    return r.items
      .map((it, n) => {
        let cita = it.cita_literal;
        let citaModelo: string | null = null;
        let v = validateItem(idx, it.texto_claro, cita);
        if (v.cita !== "verificada") {
          const anchored = anchorToSource(idx, cita);
          if (anchored) {
            const v2 = validateItem(idx, it.texto_claro, anchored);
            if (v2.cita === "verificada") {
              citaModelo = cita;
              cita = anchored;
              v = v2;
            }
          }
        }
        return {
          ...it,
          cita_literal: cita,
          id: `i${n}`,
          estado: "pendiente" as const,
          editado: false,
          override: false,
          original: { texto_claro: it.texto_claro, cita_literal: cita },
          citaModelo,
          v,
        };
      })
      .sort((a, b) => order(a.seccion) - order(b.seccion));
  }

  async function accept(r: Resumen, m: Meta, src: string) {
    setResumen(r);
    setMeta(m);
    setItems(buildItems(r, src));
    setHash(m.fuente?.huella ?? (await sha256(src)));
    setApproval(null);
    setSel(null);
    setTab("legal");
    setStep("result");
  }

  async function generate() {
    setError(null);
    if (source.trim().length < 500) return setError("Carga o pega una póliza (mínimo 500 caracteres).");
    if (!fuenteValida) return setError("Legal debe validar la fuente antes de generar.");
    if (source.length > MAX_CHARS) return setError(`El texto supera ${MAX_CHARS.toLocaleString("es-PE")} caracteres. Recórtalo a las condiciones relevantes.`);
    // Texto pegado o editado: se anonimiza aquí, antes de que salga del navegador.
    const a = anonimizar(source);
    const texto = a.texto;
    if (a.total > 0) {
      setSource(texto);
      setAnon((prev) => {
        const r: Partial<Record<TipoDato, number>> = { ...(prev?.reemplazos ?? {}) };
        for (const [k, v] of Object.entries(a.reemplazos)) r[k as TipoDato] = (r[k as TipoDato] ?? 0) + (v ?? 0);
        return { total: (prev?.total ?? 0) + a.total, reemplazos: r };
      });
    }
    setStep("loading");
    setProgress(0);
    setElapsed(0);
    const t0 = Date.now();
    timer.current = setInterval(() => setElapsed(Math.round((Date.now() - t0) / 1000)), 500);
    const ac = new AbortController();
    abortRef.current = ac;
    try {
      const res = await fetch("/api/simplify", {
        signal: ac.signal,
        method: "POST",
        headers: { "Content-Type": "application/json", "x-access-code": accessCode },
        body: JSON.stringify({
          text: texto,
          guia: guiaId,
          validacion: validacion && {
            huella: validacion.huella,
            revisor: validacion.revisor,
            fecha: validacion.fecha,
            observacion: validacion.observacion,
            firma: validacion.firma,
          },
        }),
      });
      if (!res.ok || !res.body) {
        const j = await res.json().catch(() => ({}));
        if (j.needCode) setNeedCode(true);
        throw new Error(j.error ?? `Error ${res.status}`);
      }
      const reader = res.body.getReader();
      const dec = new TextDecoder();
      let buf = "";
      let done = false;
      while (!done) {
        const chunk = await reader.read();
        done = chunk.done;
        buf += dec.decode(chunk.value ?? new Uint8Array(), { stream: !done });
        const lines = buf.split("\n");
        buf = lines.pop() ?? "";
        for (const line of lines) {
          if (!line.trim()) continue;
          const ev = JSON.parse(line);
          if (ev.type === "progress") setProgress(ev.chars);
          if (ev.type === "error") throw new Error(ev.error);
          if (ev.type === "result") {
            await accept(ev.resumen, ev.meta, texto);
            return;
          }
        }
      }
      throw new Error("La conexión terminó sin resultado.");
    } catch (e) {
      if (ac.signal.aborted) {
        setStep((s) => (s === "loading" ? "input" : s));
        return;
      }
      setError((e as Error).message);
      setStep("input");
    } finally {
      if (timer.current) clearInterval(timer.current);
    }
  }

  async function usePrecomputed() {
    if (!sampleId) return;
    setError(null);
    const r = await fetch(`/samples/${sampleId}.json`);
    if (!r.ok) return setError("No hay resultado precalculado para esta póliza.");
    const j = await r.json();
    // El resultado precalculado se generó antes; la constancia que se muestra es la de esta certificación.
    await accept(j.resumen, { ...j.meta, precalculado: true, ...(fuenteValida ? { fuente: { revisor: validacion!.revisor, fecha: validacion!.fecha, huella: validacion!.huella, observacion: validacion!.observacion } } : {}) }, source);
  }

  // ---------- Revisión ----------
  function update(id: string, patch: Partial<ReviewItem>) {
    setApproval(null);
    setItems((list) =>
      list.map((i) => {
        if (i.id !== id) return i;
        const n = { ...i, ...patch };
        if ("texto_claro" in patch || "cita_literal" in patch) {
          n.editado = n.texto_claro !== i.original.texto_claro || n.cita_literal !== i.original.cita_literal;
          n.v = validateItem(fuente, n.texto_claro, n.cita_literal);
          n.override = false;
        }
        return n;
      }),
    );
  }

  const stats = useMemo(() => {
    const vis = items.filter((i) => i.estado !== "descartado");
    const ver = vis.filter((i) => i.v.cita === "verificada").length;
    const cifrasOk = vis.filter((i) => i.v.cifrasSinRespaldo.length === 0).length;
    const blocking = items.filter(isBlocking).length;
    const noCubre = vis.filter((i) => i.seccion === "no_cubre").length;
    const faltantes = (["cubre", "montos", "como_reclamar", "contactos"] as const).filter((s) => !vis.some((i) => i.seccion === s));
    const clauses = findClauses(source);
    const covered = clauses.filter((c, k) => {
      const end = clauses[k + 1]?.index ?? source.length;
      return vis.some((i) => i.v.rango && i.v.rango[0] >= c.index && i.v.rango[0] < end);
    });
    const plain = [resumen?.en_una_frase ?? "", ...vis.map((i) => `${i.titulo}. ${i.texto_claro}`)].join("\n");
    return {
      total: vis.length,
      ver,
      pct: vis.length ? Math.round((ver / vis.length) * 100) : 0,
      cifrasOk,
      blocking,
      noCubre,
      faltantes,
      clauses,
      covered,
      legSrc: readability(source),
      legOut: readability(plain),
    };
  }, [items, source, resumen]);

  const selItem = items.find((i) => i.id === sel);

  useEffect(() => {
    if (!sel) return;
    document.getElementById("hl-current")?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [sel]);

  function approve() {
    if (!revisor.trim() || stats.blocking > 0) return;
    setApproval({
      revisor: revisor.trim(),
      fecha: new Date().toLocaleString("es-PE", { dateStyle: "long", timeStyle: "short" }),
    });
  }

  function exportHtml() {
    if (!resumen || !meta) return;
    const body = renderToStaticMarkup(
      <ClientDoc resumen={resumen} items={items} partner={partner} approval={approval} sourceHash={hash} modelo={meta.modelo} fuente={meta.fuente} guia={meta.guia} showBadges={false} />,
    );
    const html = `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${resumen.producto.nombre} – Resumen claro</title><style>body{margin:0;padding:16px;background:#f6f7f9}${DOC_CSS}</style></head><body>${body}</body></html>`;
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([html], { type: "text/html" }));
    a.download = `resumen-claro-${(resumen.producto.numero_poliza || "poliza").replace(/[^\w-]+/g, "_")}${approval ? "" : "-BORRADOR"}.html`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
  }

  // Fuente con resaltados
  const sourceView = useMemo(() => {
    if (step !== "result") return null;
    const ranges = items
      .filter((i) => i.v.rango && i.estado !== "descartado")
      .map((i) => ({ r: i.v.rango as [number, number], id: i.id }))
      .sort((a, b) => a.r[0] - b.r[0]);
    // Une rangos solapados para que ninguna cita quede sin dibujar.
    const groups: { r: [number, number]; ids: string[] }[] = [];
    for (const { r, id } of ranges) {
      const last = groups[groups.length - 1];
      if (last && r[0] < last.r[1]) {
        last.r[1] = Math.max(last.r[1], r[1]);
        last.ids.push(id);
      } else groups.push({ r: [r[0], r[1]], ids: [id] });
    }
    const out: React.ReactNode[] = [];
    let pos = 0;
    for (const { r, ids } of groups) {
      const current = sel !== null && ids.includes(sel);
      out.push(conTitulos(source, pos, r[0], `t${pos}`));
      out.push(
        <mark key={ids[0]} id={current ? "hl-current" : undefined} className={current ? "" : "cited"} onClick={() => setSel(current ? sel : ids[0])}>
          {conTitulos(source, r[0], r[1], `m${r[0]}`)}
        </mark>,
      );
      pos = r[1];
    }
    out.push(conTitulos(source, pos, source.length, `t${pos}`));
    return out;
  }, [items, source, sel, step]);

  // ---------- Render ----------
  return (
    <>
      <div className="topbar noprint">
        <div className="brand"><Icon name="doc" size={20} /> Póliza Clara <small>· prototipo</small></div>
        <div className="row">
          {step === "result" && <button className="btn sm" onClick={() => setStep("input")}>← Nueva póliza</button>}
          <Link href="/acerca" className="small">Cómo funciona</Link>
        </div>
      </div>

      <div className="wrap">
        {(() => {
          const hechos = [
            !!curacion && !curacion.clasif.bloquea,
            fuenteValida || step === "result",
            step === "result",
            !!approval,
            !!approval && step === "result" && !!plantillaPorId(plantillaId),
          ];
          const actual = hechos.findIndex((h) => !h);
          return <Pasos hechos={hechos} actual={actual < 0 ? 5 : actual} />;
        })()}
        {step !== "result" && (
          <div className="stack">
            <div>
              <p className="eyebrow" style={{ margin: "0 0 6px" }}>Seguros embebidos · prototipo</p>
              <h1>De póliza legal a resumen que el cliente entiende</h1>
              <p className="lede">
                Primero certificamos, después la IA interpreta: cada frase queda anclada a su cláusula, un validador sin IA lo comprueba y Legal aprueba antes de publicar.
              </p>
            </div>

            {error && <div className="alert bad">{error}</div>}

            {step === "loading" ? (
              <div className="card">
                <div className="row"><div className="spinner" /><b>Generando el resumen claro… {elapsed}s</b></div>
                <ol className="steps small">
                  <li className="done">Póliza recibida ({source.length.toLocaleString("es-PE")} caracteres)</li>
                  <li className={progress > 0 ? "done" : "cur"}>La IA analiza coberturas, exclusiones, montos y plazos</li>
                  <li className={progress > 0 ? "cur" : ""}>Redactando en lenguaje claro con citas literales{progress > 0 ? ` (${progress.toLocaleString("es-PE")} caracteres)` : ""}</li>
                  <li>Validación automática de cada cita y cifra contra la póliza</li>
                </ol>
                <div className="row">
                  <span className="small muted">Suele tomar entre 30 y 60 segundos.</span>
                  <span className="spacer" />
                  <button className="btn sm" onClick={() => abortRef.current?.abort()}>Cancelar</button>
                  {conPrecalculado && elapsed >= 20 && (
                    <button className="btn sm primary" onClick={() => { abortRef.current?.abort(); usePrecomputed(); }}>
                      Usar resultado precalculado
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <div className="grid2">
                <div className="card stack">
                  <h2>Carga la póliza</h2>
                  <div role="group" aria-labelledby="ejemplos-label">
                    <p id="ejemplos-label" className="field-label" style={{ margin: 0 }}>Pólizas públicas de Pacífico Seguros</p>
                    <p className="small muted" style={{ margin: "0 0 8px" }}>Se curan y anonimizan al cargarlas.</p>
                    <div className="row" style={{ gap: 8 }}>
                      {SAMPLES.map((s) => (
                        <button key={s.id} className="btn sm pick" aria-pressed={sampleId === s.id} onClick={() => loadSample(s.id)}>
                          {s.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="drop">
                    <label>
                      <b>Subir PDF</b> (con texto, máx. 4 MB)
                      <input type="file" accept="application/pdf" className="sr-only" onChange={(e) => e.target.files?.[0] && onPdf(e.target.files[0])} />
                    </label>
                  </div>
                  {pdfInfo && <div className="alert ok small">{pdfInfo}</div>}
                  <div>
                    <div className="row">
                      <label className="field-label" htmlFor="poliza-texto" style={{ margin: 0 }}>…o pega el texto de la póliza</label>
                      <span className="spacer" />
                      <span className={"small " + (source.length > MAX_CHARS ? "" : "muted")} style={{ color: source.length > MAX_CHARS ? "var(--bad)" : undefined, fontVariantNumeric: "tabular-nums" }}>
                        {source.length.toLocaleString("es-PE")} / {MAX_CHARS.toLocaleString("es-PE")}
                      </span>
                    </div>
                    <p className="small muted" style={{ margin: "0 0 6px" }}>Tras cargarla se muestra ya curada en Markdown: sin índice, sin «Página N de M» y con los artículos como títulos.</p>
                    <textarea
                      id="poliza-texto"
                      className="src"
                      value={source}
                      placeholder="Condiciones generales y particulares…"
                      onChange={(e) => {
                        setSource(e.target.value);
                        setSampleId(null);
                      }}
                    />
                  </div>
                </div>

                <div className="card stack">
                  <h2>1 · Curación y análisis <span className="small muted">· IA + código</span></h2>
                  {!curacion && <p className="small muted" style={{ margin: 0 }}>Carga una póliza para ver su curación.</p>}
                  {needCode && (
                    <div className="row">
                      <label className="small muted" style={{ width: 120 }}>Código de acceso</label>
                      <input
                        className="text"
                        value={accessCode}
                        onChange={(e) => {
                          setAccessCode(e.target.value);
                          ss("pc-code", e.target.value);
                        }}
                      />
                    </div>
                  )}
                  {curacion && (
                    <div className="curacion">
                      <div className="row" style={{ gap: 8 }}>
                        <b>Curación de la fuente</b>
                        <span className="spacer" />
                        <span className={"chip " + (curacion.clasif.bloquea ? "bad" : "ok")}>
                          {curacion.clasif.bloquea ? "✗ " : "✓ "}
                          {curacion.clasif.etiqueta}
                        </span>
                      </div>
                      <p className="small" style={{ margin: "6px 0 0" }}>{curacion.clasif.razon}</p>
                      <div className="row small" style={{ marginTop: 6, gap: 6 }}>
                        <b>Datos personales:</b>
                        {anon && anon.total > 0 ? (
                          <span className="chip ok" title="Se reemplazan antes de enviar el texto al modelo">
                            <Icon name="shield" size={14} /> {anon.total} reemplazados ·{" "}
                            {Object.entries(anon.reemplazos)
                              .map(([k, v]) => `${ETIQUETA_DATO[k as TipoDato]} (${v})`)
                              .join(", ")}
                          </span>
                        ) : (
                          <span className="chip neutral">No se detectaron en campos del asegurado</span>
                        )}
                      </div>
                      {!curacion.clasif.bloquea && (
                        <div className="checklist">
                          <b className="small">Secciones mínimas</b>
                          <ul>
                            {curacion.checklist.items.map((i) => (
                              <li key={i.clave} className={i.encontrada ? "ok" : i.critica ? "bad" : "warn"} title={i.cita ?? "No encontrada"}>
                                {i.encontrada ? "✓" : "✗"} {i.nombre}
                                {i.critica && <span className="muted"> · crítica</span>}
                                {i.cita && <span className="muted"> — «{i.cita.slice(0, 60)}{i.cita.length > 60 ? "…" : ""}»</span>}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                      {!curacion.clasif.bloquea && curacion.observaciones.length > 0 && (
                        <div className="obs-resumen small">
                          <b>Observaciones para certificar ({curacion.observaciones.length}):</b>{" "}
                          {curacion.observaciones.filter((o) => o.responsable === "Legal").length} de Legal ·{" "}
                          {curacion.observaciones.filter((o) => o.responsable === "Socio").length} con datos del socio
                        </div>
                      )}
                    </div>
                  )}
                  {curacion && !curacion.clasif.bloquea && (
                    <div className="curacion paso">
                      <h2>2 · Certificación <span className="small muted">· Legal + socio</span></h2>
                      {!fuenteValida && curacion.observaciones.length > 0 && (
                        <>
                          <div className="row small" style={{ gap: 8 }}>
                            <span className="muted">La IA marca, no decide: cada observación la resuelve una persona y su respuesta se firma con la fuente.</span>
                            <span className="spacer" />
                            <button className="btn sm ghost" onClick={() => setResol(resolucionesDemo(curacion.observaciones))} title="Solo para la demo">
                              Completar con respuestas de ejemplo
                            </button>
                          </div>
                          {curacion.observaciones.map((o) => (
                            <ObsCard key={o.id} o={o} r={resol[o.id]} onChange={(r) => setResol((x) => ({ ...x, [o.id]: r }))} />
                          ))}
                        </>
                      )}
                      <div className="validacion">
                          <b className="small">Firma de Legal sobre la fuente</b>
                          {fuenteValida ? (
                            <div className="row small" style={{ gap: 6, marginTop: 4 }}>
                              <span className="chip ok"><Icon name="lock" size={14} /> Fuente validada por {validacion!.revisor}</span>
                              <span className="muted">
                                {new Date(validacion!.fecha).toLocaleString("es-PE", { dateStyle: "medium", timeStyle: "short" })} · huella {validacion!.huella.slice(0, 12)}…
                              </span>
                              {validacion!.observacion && <span className="chip warn">{validacion!.observacion}</span>}
                              <button className="btn sm" onClick={descargarFuente} title="Fuente curada en Markdown, con el anexo y la constancia de firma">
                                Descargar fuente certificada (.md)
                              </button>
                            </div>
                          ) : (
                            <>
                              {validacion && <div className="alert warn small" style={{ marginTop: 4 }}>El texto cambió después de la validación: hay que validarlo de nuevo.</div>}
                              {curacion.checklist.faltanCriticas.length > 0 && (
                                <label className="small alert bad" style={{ display: "block", marginTop: 6 }}>
                                  <input type="checkbox" checked={confirmaFaltantes} onChange={(e) => setConfirmaFaltantes(e.target.checked)} /> Confirmo que la póliza
                                  no trae: <b>{curacion.checklist.faltanCriticas.join(", ")}</b>. Lo revisé y aun así la valido (queda registrado).
                                </label>
                              )}
                              <label className="field-label" htmlFor="revisor-fuente" style={{ marginTop: 10 }}>Revisor de Legal que certifica</label>
                              <div className="row" style={{ gap: 8 }}>
                                <input id="revisor-fuente" className="text" placeholder="Nombre del revisor de Legal" autoComplete="name" value={revisorFuente} onChange={(e) => setRevisorFuente(e.target.value)} />
                                <button
                                  className="btn sm"
                                  disabled={
                                    validando ||
                                    revisorFuente.trim().length < 3 ||
                                    (curacion.checklist.faltanCriticas.length > 0 && !confirmaFaltantes) ||
                                    faltantes(curacion.observaciones, resol).length > 0
                                  }
                                  onClick={validarFuente}
                                >
                                  {validando ? "Certificando…" : "Certificar fuente"}
                                </button>
                              </div>
                              <p className="small muted" style={{ margin: "6px 0 0" }}>
                                {faltantes(curacion.observaciones, resol).length > 0
                                  ? `Faltan ${faltantes(curacion.observaciones, resol).length} observaciones por resolver. `
                                  : ""}
                                Confirma que es la versión vigente; las respuestas se agregan como «Anexo de curación» y se firman con el texto. Sin esta firma no se genera nada.
                                (Prototipo: en producción, inicio de sesión con rol de Legal y del socio).
                              </p>
                            </>
                          )}
                      </div>
                    </div>
                  )}
                  {curacion && (
                    <div className="curacion" style={{ display: curacion.clasif.bloquea ? undefined : "none" }}>
                      {curacion.clasif.bloquea && (
                        <div className="alert bad small" style={{ marginTop: 8 }}>
                          Generación bloqueada: solo se resumen pólizas (condiciones generales y particulares). Carga el documento contractual.
                        </div>
                      )}
                      <details className="small" style={{ marginTop: 6 }}>
                        <summary>
                          Señales: {curacion.clasif.senalesContractuales.length} contractuales · {curacion.clasif.senalesComerciales.length} comerciales
                        </summary>
                        <ul style={{ margin: "6px 0 0", paddingLeft: 18 }}>
                          {[...curacion.clasif.senalesContractuales.map((s) => ({ ...s, t: "contrato" })), ...curacion.clasif.senalesComerciales.map((s) => ({ ...s, t: "comercial" }))].map((s, k) => (
                            <li key={k}>
                              <b>{s.nombre}</b> <span className="muted">({s.t})</span>: <i>«{s.cita.slice(0, 140)}{s.cita.length > 140 ? "…" : ""}»</i>
                            </li>
                          ))}
                        </ul>
                      </details>
                      {curacion.clasif.bloquea && curacion.tensiones.length > 0 && (
                        <div className="alert warn small" style={{ marginTop: 8 }}>
                          <b>Tensión a revisar por Legal ({curacion.tensiones.length}):</b>
                          {curacion.tensiones.map((t, k) => (
                            <div key={k} style={{ marginTop: 4 }}>
                              Ofrece: <i>«{t.cubre}»</i>
                              <br />
                              Excluye: <i>«{t.excluye}»</i>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                  {curacion && !curacion.clasif.bloquea && !fuenteValida && (
                    <div className="locked">
                      <Icon name="lock" />
                      <span><b>3 · Generación</b> se habilita cuando Legal certifique la fuente (paso 2).</span>
                    </div>
                  )}
                  {fuenteValida && (<>
                  <div className="curacion paso">
                    <h2>3 · Generación simple <span className="small muted">· IA + Marketing</span></h2>
                    <div className="row small" style={{ gap: 8 }}>
                      <label className="field-label" htmlFor="guia-tono" style={{ margin: 0 }}>Guía de tono</label>
                      <select id="guia-tono" className="text" value={guiaId} onChange={(e) => setGuiaId(e.target.value)}>
                        {GUIAS.map((g) => (
                          <option key={g.id} value={g.id}>{g.nombre} ({g.trato === "tu" ? "tú" : "usted"})</option>
                        ))}
                      </select>
                      <span className="chip ok">✓ {guia.aprobadaPor}</span>
                    </div>
                    <ul className="small muted" style={{ margin: "6px 0 0", paddingLeft: 18 }}>
                      {guia.reglas.map((r) => <li key={r}>{r}</li>)}
                    </ul>
                    <p className="small muted" style={{ margin: "6px 0 0" }}>
                      La guía cambia solo el estilo. Cada frase debe citar su cláusula (o el anexo) y un validador sin IA lo comprueba.
                    </p>
                  </div>
                  <div className="row">
                    <button className="btn primary" onClick={generate} disabled={!source.trim() || !!curacion?.clasif.bloquea || !fuenteValida}>
                      Generar resumen claro
                    </button>
                    {conPrecalculado && (
                      <button className="btn ghost sm" onClick={usePrecomputed} title="Para demos sin conexión o si la API está lenta">
                        Usar resultado precalculado
                      </button>
                    )}
                  </div>
                  </>)}
                  <p className="small muted" style={{ margin: 0 }}>
                    El texto se envía al servidor y de ahí al modelo de IA configurado, sin guardarse. Los datos personales se reemplazan antes de enviarlo.
                  </p>
                </div>
              </div>
            )}
          </div>
        )}

        {step === "result" && resumen && meta && (
          <>
            <div className="metrics noprint">
              <div className="metric"><div className="v">{meta.segundos}s</div><div className="l">Tiempo de generación{meta.precalculado ? " (precalculado)" : ""}</div></div>
              <div className="metric"><div className="v" style={{ color: stats.pct === 100 ? "var(--ok)" : "var(--warn)" }}>{stats.pct}%</div><div className="l">Citas verificadas literalmente ({stats.ver}/{stats.total})</div></div>
              <div className="metric"><div className="v">{stats.cifrasOk}/{stats.total}</div><div className="l">Ítems con cifras respaldadas</div></div>
              <div className="metric"><div className="v">{stats.legSrc.inflesz} → {stats.legOut.inflesz}</div><div className="l">Legibilidad INFLESZ (póliza → resumen)<br />{stats.legSrc.nivel} → {stats.legOut.nivel}</div></div>
              <div className="metric"><div className="v">{stats.legSrc.palabras.toLocaleString("es-PE")} → {stats.legOut.palabras.toLocaleString("es-PE")}</div><div className="l">Palabras a leer</div></div>
              {stats.clauses.length > 0 && <div className="metric"><div className="v">{stats.covered.length}/{stats.clauses.length}</div><div className="l">Artículos de la póliza reflejados</div></div>}
            </div>

            <div className="tabs noprint">
              <button className={"tab" + (tab === "legal" ? " active" : "")} onClick={() => setTab("legal")}>
                4 · Aprobación de Legal {stats.blocking > 0 && <span className="chip bad">{stats.blocking} por resolver</span>}
              </button>
              <button className={"tab" + (tab === "cliente" ? " active" : "")} onClick={() => setTab("cliente")}>
                5 · Plantilla del socio {approval ? <span className="chip ok">Aprobado</span> : <span className="chip neutral">Borrador</span>}
              </button>
            </div>

            {tab === "cliente" && (
              <div className="stack">
                <div className="card noprint">
                  <div className="row" style={{ gap: 8 }}>
                    <b>Plantilla del socio · Diseño</b>
                    <select className="text" value={plantillaId} onChange={(e) => aplicarPlantilla(e.target.value)}>
                      {PLANTILLAS.map((p) => (
                        <option key={p.id} value={p.id}>{p.socio}</option>
                      ))}
                      <option value="personalizada">Personalizada (sin aprobar)</option>
                    </select>
                    {plantillaPorId(plantillaId) ? (
                      <span className="chip ok">✓ {plantillaPorId(plantillaId)!.aprobadaPor}</span>
                    ) : (
                      <span className="chip warn">Plantilla sin aprobación de Diseño</span>
                    )}
                  </div>
                  {plantillaId === "personalizada" && (
                    <div className="row small" style={{ gap: 8, marginTop: 8 }}>
                      <input className="text" value={partner.nombre} placeholder="Nombre del socio" onChange={(e) => setPartner({ ...partner, nombre: e.target.value })} />
                      <input type="color" value={partner.color} onChange={(e) => setPartner({ ...partner, color: e.target.value })} title="Color de marca" />
                      <input type="file" accept="image/*" onChange={(e) => e.target.files?.[0] && onLogo(e.target.files[0])} />
                    </div>
                  )}
                  <p className="small muted" style={{ margin: "6px 0 0" }}>
                    Diseño aprueba la plantilla una vez por socio; el contenido aprobado por Legal se acopla sin cambiar el texto. La difusión por canal (web, correo, WhatsApp) queda fuera de esta demo.
                  </p>
                </div>
                <div className="row noprint">
                  <button className="btn" onClick={exportHtml}>Descargar HTML{approval ? "" : " (borrador)"}</button>
                  <button className="btn" onClick={() => window.print()}>Imprimir / Guardar PDF</button>
                  {!approval && <span className="small muted">Mientras Legal no apruebe, todo lo que exportes lleva la marca «BORRADOR – NO PUBLICAR».</span>}
                </div>
                <ClientDoc resumen={resumen} items={items} partner={partner} approval={approval} sourceHash={hash} modelo={meta.modelo} fuente={meta.fuente} guia={meta.guia} />
                <style>{DOC_CSS}</style>
              </div>
            )}

            {tab === "legal" && (
              <div className="stack noprint">
                {stats.noCubre === 0 && <div className="alert bad">No se detectaron exclusiones en el resumen: revisar la póliza antes de aprobar.</div>}
                {stats.faltantes.length > 0 && (
                  <div className="alert bad">
                    Faltan secciones clave en el resumen: {stats.faltantes.map((s) => SECCION_TITULO[s].titulo).join(", ")}. Verificar si la póliza las trata antes de aprobar.
                  </div>
                )}
                {resumen.notas_para_legal.length > 0 && (
                  <div className="alert warn">
                    <b>Notas de la IA para Legal:</b>
                    <ul style={{ margin: "4px 0 0", paddingLeft: 20 }}>{resumen.notas_para_legal.map((n, k) => <li key={k}>{n}</li>)}</ul>
                  </div>
                )}
                {stats.clauses.length > stats.covered.length && (
                  <details className="alert warn">
                    <summary>
                      {stats.clauses.length - stats.covered.length} artículos de la póliza no están reflejados en ninguna cita. Ver cuáles.
                    </summary>
                    <p className="small" style={{ margin: "6px 0 0" }}>
                      {stats.clauses.filter((c) => !stats.covered.includes(c)).map((c) => c.ref).join(" · ")}
                    </p>
                  </details>
                )}

                <div className="card row">
                  <b>Aprobación</b>
                  <input className="text" aria-label="Nombre del revisor de Legal que aprueba" placeholder="Nombre del revisor de Legal" autoComplete="name" value={revisor} onChange={(e) => setRevisor(e.target.value)} />
                  <button className="btn ok" disabled={stats.blocking > 0 || !revisor.trim() || !!approval} onClick={approve}>
                    {approval ? "✓ Aprobado" : "Aprobar para publicar"}
                  </button>
                  <span className="small muted">
                    {approval
                      ? `Aprobado por ${approval.revisor} · ${approval.fecha}`
                      : stats.blocking > 0
                        ? `Bloqueado: ${stats.blocking} ítem(s) sin cita o cifra verificada. Corrígelos, descártalos o confírmalos manualmente.`
                        : "Todas las citas y cifras están verificadas."}
                  </span>
                  <span className="spacer" />
                  <label className="small check"><input type="checkbox" checked={onlyIssues} onChange={(e) => setOnlyIssues(e.target.checked)} /> Solo pendientes</label>
                </div>

                <div className="review">
                  <div>
                    {SECCIONES.map((sec) => {
                      const list = items.filter((i) => i.seccion === sec && (!onlyIssues || isBlocking(i)));
                      if (!list.length) return null;
                      return (
                        <div key={sec}>
                          <div className="sechead"><Icon name={SECCION_TITULO[sec].icono as IconName} /> {SECCION_TITULO[sec].titulo}</div>
                          {list.map((i) => (
                            <ItemCard key={i.id} i={i} selected={sel === i.id} onSelect={() => setSel(i.id)} onChange={(p) => update(i.id, p)} />
                          ))}
                        </div>
                      );
                    })}
                  </div>
                  <div className="card sourcepane">
                    <div className="small muted" style={{ fontFamily: "system-ui", marginBottom: 8 }}>
                      Póliza original · {selItem ? <>resaltado: <b>{selItem.referencia}</b></> : "haz clic en un ítem para ubicar su cita"}
                    </div>
                    {sourceView}
                  </div>
                </div>
              </div>
            )}
            <p className="small muted noprint" style={{ marginTop: 16 }}>
              Modelo: {meta.modelo} · Prompt {meta.prompt} · Tokens: {meta.tokens_entrada.toLocaleString("es-PE")} entrada / {meta.tokens_salida.toLocaleString("es-PE")} salida · Huella fuente {hash.slice(0, 12)}…
            </p>
          </>
        )}
      </div>
    </>
  );
}

// Fuente curada en Markdown: los títulos («## CAPÍTULO…») se muestran como títulos, sin los «#».
// Los «#» se ocultan con CSS en lugar de borrarlos: así las posiciones del resaltado siguen exactas.
function conTitulos(src: string, desde: number, hasta: number, clave: string): React.ReactNode {
  const out: React.ReactNode[] = [];
  let i = desde;
  let k = 0;
  while (i < hasta) {
    const fin = src.indexOf("\n", i);
    const finLinea = fin < 0 || fin >= hasta ? hasta : fin + 1;
    const linea = src.slice(i, finLinea);
    const inicioDeLinea = i === 0 || src[i - 1] === "\n";
    const m = inicioDeLinea ? /^(#{1,6})\s/.exec(linea) : null;
    if (m) {
      out.push(
        <span key={`${clave}-${k++}`} className={`md-h md-h${m[1].length}`}>
          <span className="md-mark">{m[0]}</span>
          {linea.slice(m[0].length)}
        </span>,
      );
    } else out.push(linea);
    i = finLinea;
  }
  return out;
}

function ItemCard({
  i,
  selected,
  onSelect,
  onChange,
}: {
  i: ReviewItem;
  selected: boolean;
  onSelect: () => void;
  onChange: (p: Partial<ReviewItem>) => void;
}) {
  const [editing, setEditing] = useState(false);
  const blocked = isBlocking(i);
  const citaChip =
    i.v.cita === "verificada" ? (
      <span className="chip ok">✓ Cita literal verificada</span>
    ) : i.v.cita === "aproximada" ? (
      <span className="chip warn">≈ Cita aproximada ({Math.round(i.v.similitud * 100)}%)</span>
    ) : (
      <span className="chip bad">✗ Cita no encontrada</span>
    );

  return (
    <div className={"ritem" + (selected ? " sel" : "") + (blocked ? " blocked" : "") + (i.estado === "descartado" ? " discarded" : "")} onClick={onSelect}>
      <div className="row" style={{ gap: 6 }}>
        <b style={{ fontSize: 14 }}>{i.titulo}</b>
        <span className="spacer" />
        {citaChip}
        {i.v.cifrasSinRespaldo.length > 0 && <span className="chip bad">Cifra sin respaldo: {i.v.cifrasSinRespaldo.join(", ")}</span>}
        {i.v.cifrasDelAnexo && i.v.cifrasDelAnexo.length > 0 && (
          <span className="chip neutral" title={i.v.cifrasDelAnexo.map((c) => `${c.cifra}: «${c.linea}»`).join(" · ")}>
            <Icon name="paperclip" size={14} /> Cifra del anexo certificado: {i.v.cifrasDelAnexo.map((c) => c.cifra).join(", ")}
          </span>
        )}
        {i.citaModelo && !i.editado && <span className="chip neutral" title={`Cita propuesta por la IA: “${i.citaModelo}”`}><Icon name="anchor" size={14} /> Anclada al texto exacto</span>}
        {i.editado && <span className="chip neutral">Editado por revisor</span>}
        {i.override && <span className="chip warn">Confirmado manualmente</span>}
      </div>
      {editing ? (
        <div className="stack" style={{ marginTop: 8 }} onClick={(e) => e.stopPropagation()}>
          <label className="small muted">Texto claro</label>
          <textarea value={i.texto_claro} onChange={(e) => onChange({ texto_claro: e.target.value })} />
          <label className="small muted">Cita literal (debe existir en la póliza)</label>
          <textarea value={i.cita_literal} onChange={(e) => onChange({ cita_literal: e.target.value })} />
          <div className="row">
            <button className="btn sm" onClick={() => setEditing(false)}>Listo</button>
            {i.editado && (
              <button className="btn sm ghost" onClick={() => onChange({ texto_claro: i.original.texto_claro, cita_literal: i.original.cita_literal })}>
                Restaurar original
              </button>
            )}
          </div>
        </div>
      ) : (
        <>
          <div style={{ marginTop: 4 }}>{i.texto_claro}</div>
          <div className="cita">“{i.cita_literal}” — {i.referencia}</div>
          {i.citaModelo && (
            <details className="small muted" style={{ marginTop: 4 }} onClick={(e) => e.stopPropagation()}>
              <summary>La IA citó con diferencias; el sistema la reemplazó por el texto exacto de la póliza</summary>
              <div className="cita" style={{ textDecoration: "line-through" }}>“{i.citaModelo}”</div>
            </details>
          )}
        </>
      )}
      <div className="row" style={{ marginTop: 8 }} onClick={(e) => e.stopPropagation()}>
        {!editing && i.estado !== "descartado" && <button className="btn sm" onClick={() => setEditing(true)}>Editar</button>}
        {i.estado === "descartado" ? (
          <button className="btn sm" onClick={() => onChange({ estado: "pendiente" })}>Restaurar</button>
        ) : (
          <button className="btn sm ghost" onClick={() => onChange({ estado: "descartado" })}>Descartar</button>
        )}
        {(i.v.cita !== "verificada" || i.v.cifrasSinRespaldo.length > 0) && i.estado !== "descartado" && (
          <label className="small check">
            <input type="checkbox" checked={i.override} onChange={(e) => onChange({ override: e.target.checked })} /> Lo revisé contra la póliza y lo confirmo
          </label>
        )}
        <span className="spacer" />
        <span className="small muted">Importancia {i.importancia}</span>
      </div>
    </div>
  );
}

// Paso 2: una observación de la curación. Legal elige un criterio o el socio completa datos.
function ObsCard({ o, r, onChange }: { o: Observacion; r?: { opcion?: string; valores?: Record<string, string> }; onChange: (r: { opcion?: string; valores?: Record<string, string> }) => void }) {
  const lista = faltantes([o], r ? { [o.id]: r } : {}).length === 0;
  return (
    <div className={"obs" + (lista ? " lista" : "")}>
      <div className="row" style={{ gap: 6 }}>
        <span className={"chip " + (o.responsable === "Legal" ? "legal" : "socio")}>{o.responsable === "Legal" ? "Legal" : "Socio"}</span>
        <b className="small">{o.titulo}</b>
        <span className="spacer" />
        {o.conteo > 1 && <span className="small muted">{o.conteo} veces</span>}
        {lista && <span className="chip ok">✓ Resuelta</span>}
      </div>
      <p className="small muted" style={{ margin: "4px 0" }}>{o.detalle}</p>
      {o.ejemplos[0] && <div className="cita small">«{o.ejemplos[0].slice(0, 200)}{o.ejemplos[0].length > 200 ? "…" : ""}»</div>}
      {o.opciones && (
        <fieldset>
          <legend>{o.pregunta}</legend>
          {o.opciones.map((op) => (
            <div key={op}>
              <label className="small check">
                <input type="radio" name={o.id} checked={r?.opcion === op} onChange={() => onChange({ opcion: op })} /> {op}
              </label>
            </div>
          ))}
        </fieldset>
      )}
      {o.campos && (
        <fieldset>
          <legend>{o.pregunta}</legend>
        <div className="row" style={{ gap: 8, marginTop: 4, flexWrap: "wrap" }}>
          {o.campos.map((c) => (
            <label key={c.clave} className="small" style={{ display: "flex", flexDirection: "column", gap: 2 }}>
              <span className="field-label" style={{ margin: 0 }}>{c.etiqueta}</span>
              <input
                className="text"
                inputMode={c.numerico ? "numeric" : undefined}
                placeholder={`Ej.: ${c.placeholder}`}
                value={r?.valores?.[c.clave] ?? ""}
                onChange={(e) => onChange({ valores: { ...(r?.valores ?? {}), [c.clave]: e.target.value } })}
              />
            </label>
          ))}
        </div>
        </fieldset>
      )}
    </div>
  );
}

// Los cinco pasos de la solución, con su estado.
function Pasos({ hechos, actual }: { hechos: boolean[]; actual: number }) {
  const nombres = ["Curación y análisis", "Certificación · Legal + socio", "Generación · IA + Marketing", "Aprobación · Legal", "Plantilla del socio · Diseño"];
  return (
    <ol className="pasos noprint" aria-label="Pasos de la solución">
      {nombres.map((n, k) => (
        <li key={n} className={hechos[k] ? "hecho" : k === actual ? "actual" : ""} aria-current={k === actual ? "step" : undefined} title={n}>
          <span className="pn" aria-hidden="true">{hechos[k] ? "✓" : k + 1}</span>
          <span className="pt">{n}{hechos[k] ? <span className="sr-only"> (completado)</span> : null}</span>
        </li>
      ))}
    </ol>
  );
}
