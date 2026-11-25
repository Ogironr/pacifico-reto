// Inspección rápida de PDFs: páginas, texto extraíble y estructura.
// Uso: node scripts/inspect-pdf.mjs <carpeta-con-pdfs> <carpeta-salida-txt>
import { readFileSync, readdirSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { extractText, getDocumentProxy } from "unpdf";

const [dir, out] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
for (const f of readdirSync(dir).filter((x) => x.toLowerCase().endsWith(".pdf"))) {
  const pdf = await getDocumentProxy(new Uint8Array(readFileSync(join(dir, f))));
  const { totalPages, text } = await extractText(pdf, { mergePages: false });
  const pages = text;
  const all = pages.join("\n\n");
  const words = (all.match(/\S+/g) ?? []).length;
  const emptyPages = pages.filter((p) => p.replace(/\s/g, "").length < 50).length;
  const heads = all.match(/(ART[IÍ]CULO|Art[ií]culo|CL[AÁ]USULA|Cl[aá]usula)\s+\d+[°º]?/g) ?? [];
  const numbered = all.match(/(^|\n)\s*\d+(\.\d+)+\.?\s+[A-ZÁÉÍÓÚ]/g) ?? [];
  const name = f.replace(/\.pdf$/i, "").replace(/[^\w-]+/g, "_");
  writeFileSync(join(out, name + ".txt"), pages.map((p, i) => `\n===== PÁGINA ${i + 1} =====\n${p}`).join(""));
  console.log(`\n### ${f}`);
  console.log(`páginas: ${totalPages} | palabras: ${words} | páginas sin texto: ${emptyPages} | encabezados Art./Cláusula: ${heads.length} | numerales tipo 1.2: ${numbered.length}`);
  console.log("inicio:", all.slice(0, 500).replace(/\s+/g, " "));
}
