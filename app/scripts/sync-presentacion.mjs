// Copia la presentación (fuente: docs/presentacion/poliza-clara.html) a public/presentacion/
// para publicarla junto al prototipo en /presentacion.
// La copia publicada es de solo lectura: sin modo edición y con noindex.
// Uso (desde app/): npm run sync:presentacion
import { readFileSync, writeFileSync, mkdirSync, copyFileSync, existsSync } from "node:fs";

const origen = new URL("../../docs/presentacion/poliza-clara.html", import.meta.url);
const destinoDir = new URL("../public/presentacion/", import.meta.url);
let html = readFileSync(origen, "utf8");

function reemplazar(buscar, poner, nombre) {
  if (!html.includes(buscar)) throw new Error(`No se encontró: ${nombre}. Revisa la presentación.`);
  html = html.replace(buscar, poner);
}

// 1. Sin modo edición: ni la tecla E ni el botón de la esquina.
reemplazar(
  "if((e.key==='e'||e.key==='E')&&!e.target.getAttribute('contenteditable')){editor.toggleEditMode()}",
  "/* edición desactivada en la versión publicada */",
  "atajo de la tecla E",
);
reemplazar(
  "</head>",
  `<meta name="robots" content="noindex,nofollow">\n<style>.edit-hotzone,.edit-toggle{display:none!important}</style>\n</head>`,
  "cierre de <head>",
);

// 2. Video de la demo: se copia junto a la presentación y se referencia con ruta absoluta
//    (la presentación se abre en /presentacion, sin barra final, y una ruta relativa fallaría).
const VIDEO = "Demo_Pacifico_1.mp4";
const videoOrigen = new URL(`../../docs/presentacion/${VIDEO}`, import.meta.url);
if (html.includes(`src="${VIDEO}`)) {
  if (!existsSync(videoOrigen)) throw new Error(`Falta el video ${VIDEO} en docs/presentacion/`);
  html = html.split(`src="${VIDEO}`).join(`src="/presentacion/${VIDEO}`);
}

mkdirSync(destinoDir, { recursive: true });
if (existsSync(videoOrigen)) copyFileSync(videoOrigen, new URL(VIDEO, destinoDir));
writeFileSync(new URL("index.html", destinoDir), html);
console.log("Presentación publicada en public/presentacion/index.html");
