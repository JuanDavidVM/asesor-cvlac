import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { chromium, type BrowserContext, type Page } from "playwright-core";

import { CvlacSimulado, paqueteDePrueba } from "../tests/cvlac-simulado/simulador.mts";

/**
 * Manual de uso. El texto está en `docs/manual-de-uso.md`; de ahí sale el PDF
 * que se abre desde la Guía (`public/manual-de-uso.pdf`).
 *
 *   npm run manual               vuelve a armar el PDF
 *   npm run manual -- capturas   además toma otra vez las pantallas
 *
 * Las capturas necesitan la presentación encendida (`npm run demo:db`,
 * `npm run demo:sembrar`, `npm run dev -- -p 3100`): solo salen datos ficticios.
 * `bot-entrada.jpg` es la página pública de entrada de CvLAC y se toma a mano.
 */
const RAIZ = join(fileURLToPath(import.meta.url), "..", "..");
const CARPETA = join(RAIZ, "docs/manual");
const APP = process.env.MANUAL_URL ?? "http://localhost:3100";
const canal = process.env.NAVEGADOR ?? "msedge";

// ---------- Pantallas ----------

const HOJA = "\ufeffTítulo;Tipo de producto;Año;Revista;Observaciones\nRobótica educativa en el aula;Artículo;2024;Revista Ficticia de Educación;\nJornada de semilleros;Ponencia;2025;;\nAplicación de inventario de laboratorio;Software;2023;;revisar\n";
const abrir = (texto: string) => (p: Page) => p.getByText(texto).first().click();
const TOMAS: [string, string, ((p: Page) => Promise<unknown>)?][] = [
  ["inicio", "/inicio"],
  ["agregar", "/registros/nuevo"],
  ["pasos", "/registros/nuevo", async (p) => {
    await p.getByText("Artículo de investigación", { exact: true }).first().click();
    await p.getByLabel("Título del artículo").fill("Robótica educativa en el aula");
    await p.getByRole("button", { name: "Continuar" }).click();
  }],
  ["importar", "/importar", (p) => p.locator("input[type=file]").first().setInputFiles({ name: "mi-produccion.csv", mimeType: "text/csv", buffer: Buffer.from(HOJA) })],
  ["registros", "/registros", (p) => p.getByRole("button", { name: "Filtrar" }).click()],
  ["registro", "/registros", abrir("Enseñanza de la programación con proyectos reales")],
  ["linea", "/registros?vista=linea"],
  ["soportes", "/registros?vista=soportes"],
  ["agenda", "/inicio?agenda=1", (p) => p.locator(".a-calendario").evaluate((e) => e.scrollIntoView({ block: "end" }))],
  ["grupo", "/#grupos", async (p) => {
    await p.locator("[data-grupo]", { hasText: "GRINTIC" }).click();
  }],
  ["seguimiento", "/seguimiento", async (p) => {
    await p.getByText("Ver qué le falta").first().click();
    await p.getByRole("button", { name: "Elegir todos" }).click();
  }],
  ["copiar", "/copiar", async (p) => {
    await p.getByRole("button", { name: "Copiar este dato" }).click();
    await p.evaluate(() => scrollTo(0, 0));
  }],
  ["asistente", "/copiar?modo=asistente"],
  ["preguntar", "/inicio", async (p) => {
    await p.keyboard.press("Control+k");
    await p.locator("dialog[open]").waitFor();
    await p.keyboard.type("¿Qué me falta?");
    await p.keyboard.press("Enter");
  }],
  ["perfil", "/perfil"],
  ["guia", "/guia?tema=cvlac"],
  ["fortalecer", "/perfil", (p) => p.locator("#fortalecer").evaluate((e) => scrollTo(0, e.getBoundingClientRect().top + scrollY - 90))],
  ["grupos", "/seguimiento", async (p) => {
    await p.getByRole("button", { name: "Grupos", exact: true }).click();
    await p.locator(".seg-grupos button", { hasText: "INTELIGO" }).click();
  }],
  ["publicar", "/portada", (p) => p.getByRole("button", { name: "Publicar" }).first().click()],
];
const foto = (nombre: string) => ({ path: join(CARPETA, `${nombre}.jpg`), type: "jpeg", quality: 84 }) as const;

async function lista(p: Page, ruta: string) {
  await p.goto(APP + ruta);
  await p.addStyleTag({ content: "nextjs-portal{display:none}" });
  await p.waitForTimeout(1500);
}
async function app(c: BrowserContext) {
  const cola = [...TOMAS];
  await Promise.all(
    [1, 2, 3, 4].map(async () => {
      for (let t = cola.shift(); t; t = cola.shift()) {
        const p = await c.newPage();
        await lista(p, t[1]);
        await t[2]?.(p);
        await p.waitForTimeout(1300);
        await p.screenshot(foto(t[0]));
        await p.close();
      }
    }),
  );
}
/** Varias imágenes, una al lado de otra. */
async function juntas(c: BrowserContext, imagenes: Buffer[], nombre: string, alto: number) {
  const p = await c.newPage();
  await p.setContent(`<body style="margin:0"><div id="t" style="display:inline-flex;gap:32px;align-items:flex-start;padding:32px;background:#eaf1f9">${imagenes.map((i) => `<img style="height:${alto || "auto"}${alto ? "px" : ""};width:${alto ? "auto" : "348px"};border-radius:24px" src="data:image/png;base64,${i.toString("base64")}">`).join("")}</div>`);
  await p.waitForTimeout(300);
  await p.locator("#t").screenshot(foto(nombre));
  await p.close();
}
async function celular(c: BrowserContext, base: BrowserContext) {
  const imagenes = await Promise.all(
    ["/inicio", "/registros", "/copiar"].map(async (r) => {
      const p = await c.newPage();
      await lista(p, r);
      return p.screenshot();
    }),
  );
  await juntas(base, imagenes, "celular", 640);
}
/** El bot, en la copia simulada de CvLAC: compara, llena y agrega integrantes. */
async function bot(base: BrowserContext) {
  const ext = join(RAIZ, "extension");
  const c = await chromium.launchPersistentContext(mkdtempSync(join(tmpdir(), "manual-")), {
    channel: canal,
    headless: true,
    deviceScaleFactor: 1.5,
    args: [`--disable-extensions-except=${ext}`, `--load-extension=${ext}`, "--host-resolver-rules=MAP scienti.minciencias.gov.co ~NOTFOUND"],
    ignoreDefaultArgs: ["--disable-extensions"],
  });
  const cvlac = new CvlacSimulado();
  await cvlac.conectar(c);
  await c.route("http://localhost:3100/**", (r) => r.fulfill({ contentType: "text/html", body: "<h1>Trayecta</h1>" }));
  if (!c.serviceWorkers().length) await c.waitForEvent("serviceworker");
  const t = await c.newPage();
  await t.goto("http://localhost:3100/copiar");
  await t.waitForTimeout(500);
  const [p] = await Promise.all([c.waitForEvent("page"), t.evaluate(`window.postMessage({de:"trayecta",accion:"enviar",paquete:${JSON.stringify(paqueteDePrueba())}},location.origin)`)]);
  await p.waitForTimeout(800);
  await p.goto("https://scienti.minciencias.gov.co/cvlac/EnRecursoHumano/inicio.do");
  const panel = p.locator("#trayecta-panel section");
  const boton = (n: string) => panel.getByRole("button", { name: n, exact: true });
  const imagenes: Buffer[] = [];
  const tomar = async (texto: string) => {
    await panel.getByText(texto).first().waitFor();
    await p.waitForTimeout(500);
    imagenes.push(await panel.screenshot());
  };
  await tomar("4 por llevar");
  await boton("Empezar").click();
  await boton("Llenar el formulario").click();
  await tomar("datos llenos");
  await p.click("#guardar");
  await panel.getByText("Ya hay uno con ese nombre").waitFor();
  await boton("Es este").click();
  await tomar("Faltan 2 integrantes");
  await c.close();
  await juntas(base, imagenes, "bot-pasos", 0);
}

// ---------- PDF ----------

const escapar = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;");
/** Como GitHub: así sirven los mismos enlaces en los dos lados. */
const ancla = (t: string) => t.toLowerCase().replace(/[^\p{L}\p{N} -]/gu, "").replace(/ /g, "-");
const enLinea = (t: string) =>
  escapar(t)
    .replace(/`([^`]+)`/g, "<kbd>$1</kbd>")
    .replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>")
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>');

/** Solo lo que usa el manual: títulos, párrafos, listas, tablas, notas e imágenes. */
export function aHtml(md: string): string {
  const salida: string[] = [];
  for (const bloque of md.replace(/\r/g, "").split(/\n{2,}/)) {
    const l = bloque.trim().split("\n");
    const primera = l[0] ?? "";
    const titulo = /^(#{1,3}) (.+)$/.exec(primera);
    const imagen = /^!\[([^\]]*)\]\(([^)]+)\)$/.exec(primera);
    const numero = /^(\d+)\. /.exec(primera);
    if (!primera) continue;
    if (titulo) salida.push(`<h${titulo[1]!.length} id="${ancla(titulo[2]!)}">${enLinea(titulo[2]!)}</h${titulo[1]!.length}>`);
    else if (imagen) salida.push(`<figure><img alt="" src="data:image/jpeg;base64,${readFileSync(join(RAIZ, "docs", imagen[2]!)).toString("base64")}"><figcaption>${enLinea(imagen[1]!)}</figcaption></figure>`);
    else if (numero) salida.push(`<ol start="${numero[1]}">${l.map((x) => `<li>${enLinea(x.replace(/^\d+\. /, ""))}</li>`).join("")}</ol>`);
    else if (primera.startsWith("- ")) salida.push(`<ul>${l.map((x) => `<li>${enLinea(x.slice(2))}</li>`).join("")}</ul>`);
    else if (primera.startsWith("> ")) salida.push(`<aside>${enLinea(l.map((x) => x.replace(/^> ?/, "")).join(" "))}</aside>`);
    else if (primera.startsWith("|")) {
      const fila = (x: string, c: string) => `<tr>${x.split("|").slice(1, -1).map((y) => `<${c}>${enLinea(y.trim())}</${c}>`).join("")}</tr>`;
      salida.push(`<table><thead>${fila(primera, "th")}</thead><tbody>${l.slice(2).map((x) => fila(x, "td")).join("")}</tbody></table>`);
    } else salida.push(`<p>${enLinea(l.join(" "))}</p>`);
  }
  return salida.join("\n");
}

const ESTILO = `
@page{size:A4;margin:20mm 18mm 20mm}
*{box-sizing:border-box}
body{margin:0;color:#0a1628;font:10.5pt/1.55 "Segoe UI",system-ui,sans-serif}
.tapa{display:flex;flex-direction:column;height:250mm;padding:18mm;border-radius:8mm;background:#004f9f;color:#fff;break-after:page}
.tapa svg{width:18mm;height:18mm}.tapa h1{margin:auto 0 4mm;color:#fff;font-size:38pt;line-height:1.08;font-weight:600;letter-spacing:-.02em}
.tapa p{max-width:110mm;margin:0;font-size:13pt;line-height:1.5}.tapa small{margin-top:16mm;font-size:10pt}
h2{margin:0 0 4mm;font-size:20pt;line-height:1.2;font-weight:600;letter-spacing:-.01em;break-before:page;break-after:avoid}
h2#contenido,h2.sigue{break-before:auto}h2.sigue{margin-top:12mm}
h3{margin:8mm 0 2mm;font-size:13.5pt;font-weight:600;break-after:avoid}
p{margin:0 0 3.5mm;orphans:3;widows:3}a{color:#004f9f;text-decoration:none}
ol,ul{margin:0 0 4mm;padding-left:6mm}li{margin-bottom:1.4mm;break-inside:avoid}
h2#contenido+ol{font-size:12pt;line-height:1.9}
figure{margin:4mm 0 6mm;break-inside:avoid}figure img{display:block;max-width:100%;max-height:97mm;margin:auto;border:1px solid #dbe3ee;border-radius:3mm}
figcaption{margin-top:2mm;color:#4a5568;font-size:9pt;text-align:center}
table{width:100%;margin:2mm 0 5mm;border-collapse:collapse}th,td{padding:2.2mm 3mm 2.2mm 0;border-bottom:1px solid #dbe3ee;text-align:left;vertical-align:top}th{font-weight:600}tr{break-inside:avoid}
aside{margin:3mm 0 5mm;padding:3.5mm 4.5mm;border-radius:3mm;background:#eaf1f9;break-inside:avoid}
kbd{padding:0 1.2mm;border-radius:1mm;background:#eef2f7;font:inherit;font-size:.94em}`;
const LOGO = '<svg viewBox="0 0 26 26"><rect width="26" height="26" rx="6.5" fill="#fff"/><path d="M5.5 6h11.2l3.8 3.8v1.4h-5.2V20h-4.6v-8.8H5.5z" fill="#004f9f"/></svg>';
/** Las secciones cortas siguen en la misma hoja. */
const SIGUEN = [1];

async function pdf(c: BrowserContext) {
  const cuerpo = aHtml(readFileSync(join(RAIZ, "docs/manual-de-uso.md"), "utf8"))
    .replace(/<h1[^>]*>.*?<\/h1>\n<p>.*?<\/p>/, "")
    .replace(/<h2 (id="(\d+)-)/g, (m, id: string, n: string) => (SIGUEN.includes(Number(n)) ? `<h2 class="sigue" ${id}` : m));
  const fecha = new Date().toLocaleDateString("es-CO", { month: "long", year: "numeric" });
  const portada = fecha[0]!.toUpperCase() + fecha.slice(1);
  const p = await c.newPage();
  await p.setContent(`<!doctype html><html lang="es"><head><title>Manual de uso de Trayecta</title><style>${ESTILO}</style></head><body><section class="tapa">${LOGO}<h1>Manual de uso de Trayecta</h1><p>Reúne tu producción, mira qué le falta y llévala a CvLAC.</p><small>${portada}. Las pantallas muestran a una persona ficticia.</small></section>${cuerpo}</body></html>`);
  await p.waitForTimeout(500);
  await p.pdf({
    path: join(RAIZ, "public/manual-de-uso.pdf"),
    preferCSSPageSize: true,
    printBackground: true,
    tagged: true,
    outline: true,
    displayHeaderFooter: true,
    headerTemplate: "<span></span>",
    footerTemplate: '<div style="width:100%;padding:0 18mm;font:8pt Segoe UI,sans-serif;color:#4a5568;text-align:right"><span class="pageNumber"></span></div>',
  });
}

mkdirSync(CARPETA, { recursive: true });
mkdirSync(join(RAIZ, "public"), { recursive: true });
const navegador = await chromium.launch({ channel: canal });
const escritorio = await navegador.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1.5, reducedMotion: "reduce" });
if (process.argv[2] === "capturas") {
  // El aviso de la extensión taparía las pantallas.
  await escritorio.addInitScript(() => localStorage.setItem("trayecta-extension-aviso", String(Date.now() + 1e10)));
  const movil = await navegador.newContext({ viewport: { width: 390, height: 800 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, reducedMotion: "reduce" });
  await Promise.all([app(escritorio), celular(movil, escritorio), bot(escritorio)]);
}
await pdf(await navegador.newContext());
await navegador.close();
console.log("Listo: public/manual-de-uso.pdf");
