import { mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { chromium } from "playwright-core";

/**
 * Imágenes para la tienda de Chrome, en `.salida/tienda`: tres capturas de
 * 1280 × 800 y la ficha pequeña de 440 × 280. Usa las capturas del manual, que
 * solo tienen datos ficticios. No muestra la página de CvLAC ni sus logos: la
 * extensión no pertenece a MinCiencias.
 *
 *   npm run extension:imagenes
 */
const RAIZ = join(fileURLToPath(import.meta.url), "..", "..");
const SALIDA = join(RAIZ, ".salida/tienda");
const foto = (n: string) => `data:image/jpeg;base64,${readFileSync(join(RAIZ, "docs/manual", `${n}.jpg`)).toString("base64")}`;
const logo = (t: number, a = "#fff", b = "#004f9f") => `<svg width="${t}" height="${t}" viewBox="0 0 26 26"><rect width="26" height="26" rx="6.5" fill="${a}"/><path d="M5.5 6h11.2l3.8 3.8v1.4h-5.2V20h-4.6v-8.8H5.5z" fill="${b}"/></svg>`;
const hoja = (cuerpo: string, fondo: string, tinta: string) => `<body style="margin:0;width:100vw;height:100vh;overflow:hidden;box-sizing:border-box;background:${fondo};color:${tinta};font-family:'Segoe UI',system-ui,sans-serif">${cuerpo}</body>`;
const conFoto = (titulo: string, n: string) => hoja(`<div style="padding:52px 80px 0"><h1 style="margin:0 0 32px;font-size:42px;font-weight:600;letter-spacing:-.02em;line-height:1.15">${titulo}</h1><img src="${foto(n)}" style="width:1120px;border-radius:20px 20px 0 0;box-shadow:0 24px 70px rgb(10 22 40/.22)"></div>`, "#eaf2fb", "#0a1628");

const IMAGENES: [string, number, number, string][] = [
  ["1-el-bot", 1280, 800, hoja(`<div style="height:100%;display:flex;flex-direction:column;justify-content:center;gap:40px;padding:0 80px"><h1 style="margin:0;font-size:46px;font-weight:600;letter-spacing:-.02em;line-height:1.15">Compara, llena y te dice qué falta.<br>Tú revisas y guardas.</h1><img src="${foto("bot-pasos")}" style="width:1120px;border-radius:28px"></div>`, "#004f9f", "#fff")],
  ["2-elige", 1280, 800, conFoto("Elige en Trayecta qué llevar", "asistente")],
  ["3-registros", 1280, 800, conFoto("Tu producción, con lo que le falta a cada producto", "registros")],
  ["ficha-440x280", 440, 280, hoja(`<div style="height:100%;box-sizing:border-box;display:flex;flex-direction:column;justify-content:space-between;padding:34px">${logo(64)}<div style="font-size:33px;font-weight:600;line-height:1.12;letter-spacing:-.02em">Trayecta<br>para CvLAC</div></div>`, "#004f9f", "#fff")],
];

mkdirSync(SALIDA, { recursive: true });
const navegador = await chromium.launch({ channel: process.env.NAVEGADOR ?? "msedge" });
for (const [nombre, width, height, html] of IMAGENES) {
  const p = await navegador.newPage({ viewport: { width, height } });
  await p.setContent(html);
  await p.waitForTimeout(300);
  await p.screenshot({ path: join(SALIDA, `${nombre}.png`) });
  await p.close();
}
await navegador.close();
console.log("Listo: .salida/tienda");
