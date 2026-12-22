import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

/**
 * Junta los tres archivos de `marcador/` en el bot, en dos presentaciones: el
 * botón (un módulo de la app) y la extensión (`extension/bot.js`). Correr tras
 * cambiar cualquiera: `npm run marcador:armar`. Una prueba avisa si quedó viejo.
 *
 * `chrome` se reemplaza por un doble sin permisos. Lo que ayuda en las ventanas
 * de CvLAC (la ciudad, el ISSN) se deja en su propio almacenamiento local.
 */
const RAIZ = join(fileURLToPath(import.meta.url), "..", "..");
export const DESTINO = join(RAIZ, "src/features/cvlac/marcador.generado.ts");
export const DESTINO_VERSION = join(RAIZ, "src/features/cvlac/version-marcador.ts");
const DOBLE = `const chrome={runtime:{id:"marcador",onMessage:{addListener:(f)=>{window.__trayectaOir=f}}},storage:{local:{get:async()=>{try{return JSON.parse(localStorage.getItem("trayecta-ayuda"))??{}}catch{return{}}},set:async(o)=>{try{localStorage.setItem("trayecta-ayuda",JSON.stringify(o))}catch{}}}}};`;
/**
 * Versión del arranque, lo único que no se actualiza solo. Subirla obliga a
 * arrastrar el botón de nuevo: solo si cambia cómo se identifica o se actualiza.
 */
const ARRANQUE = "a1";

/**
 * Fuera de CvLAC también responde. En Trayecta avisa que ya está puesto, con su
 * versión, y si la pantalla abierta no lo usa lleva a la que sí. En otra página
 * dice a dónde ir, con un cuadro propio: algunos navegadores callan `alert`.
 */
const FUERA = `const EN_CVLAC=location.hostname==="scienti.minciencias.gov.co";
if(location.origin==="__ORIGEN__"){
try{localStorage.setItem("trayecta-marcador","${ARRANQUE}")}catch{}
window.postMessage({de:"marcador-trayecta",version:"${ARRANQUE}"},location.origin);
if(!document.querySelector("[data-usa-bot]"))location.assign("/copiar?modo=asistente");
return}
if(!EN_CVLAC){
document.getElementById("trayecta-aviso")?.remove();
const a=document.createElement("div");a.id="trayecta-aviso";
a.style.cssText="all:initial;position:fixed;top:16px;right:16px;z-index:2147483647;width:300px;padding:18px;border-radius:20px;background:#fff;color:#0a1628;box-shadow:0 18px 60px rgb(10 22 40/.32);font:15px/1.45 system-ui,sans-serif";
const p=document.createElement("p");p.textContent="Este botón trabaja dentro de CvLAC. Ábrelo, inicia sesión y tócalo allá.";p.style.cssText="margin:0 0 12px";
const e=document.createElement("a");e.textContent="Abrir CvLAC";e.href="https://scienti.minciencias.gov.co/cvlac/Login/pre_s_login.do";e.style.cssText="display:block;padding:11px;border-radius:99px;background:#004f9f;color:#fff;text-align:center;text-decoration:none;font-weight:500";
a.append(p,e);document.documentElement.append(a);setTimeout(()=>a.remove(),12000);
return}`;

/**
 * Lo que queda guardado en la barra de la persona es una copia fija. Si Trayecta
 * abrió la pestaña, primero le pide el código de hoy y corre ese: así una mejora
 * no obliga a arrastrar el botón otra vez. Sin respuesta, corre el que trae.
 */
const AL_DIA = `if(!window.__trayectaAlDia){
window.__trayectaAlDia=true;
if(window.opener){
const listo=(codigo)=>{clearTimeout(reloj);window.removeEventListener("message",oir);if(!codigo)return trayectaBot();const s=document.createElement("script");s.textContent=codigo;document.documentElement.append(s);s.remove();if(!window.__trayectaAbrir)trayectaBot()};
const oir=(e)=>{if(e.origin==="__ORIGEN__"&&e.data?.de==="trayecta"&&e.data.accion==="codigo")listo(typeof e.data.codigo==="string"?e.data.codigo:null)};
const reloj=setTimeout(listo,1500,null);
window.addEventListener("message",oir);
window.opener.postMessage({de:"marcador-cvlac",accion:"codigo",version:"__VERSION__"},"__ORIGEN__");
return}}`;

/** Quita comentarios de línea completa y sangría: el marcador pesa menos y hace lo mismo. */
const aligerar = (js: string) =>
  js
    .replace(/\r/g, "")
    .replace(/^\s*\/\*\*[\s\S]*?\*\/\s*$/gm, "")
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith("//"))
    .join("\n");

export const DESTINO_EXTENSION = join(RAIZ, "extension/bot.js");

/**
 * El bot de la extensión. Va completo dentro del paquete, como exige la tienda:
 * sin lo que solo usa el botón, que es pedir código nuevo y trabajar en un marco.
 */
export function armarExtension(): string {
  const leer = (ruta: string) => readFileSync(join(RAIZ, "marcador", ruta), "utf8").replace(/\r/g, "");
  const panel = leer("marcador.js").replace(/\/\/ <marcador>[\s\S]*?\/\/ <\/marcador>/, "const ir = (direccion) => location.assign(direccion);").replaceAll("__ORIGEN__", "http://localhost:3100");
  return `// Generado por scripts/armar-marcador.ts desde marcador/. No se edita a mano.\n(() => {\nif (window.__trayectaAbrir) return;\nconst EXTENSION = true;\n${DOBLE}\n${leer("pagina.js")}\n${leer("cvlac.js")}\n${panel}\n})();\n`;
}

export function armar(): { version: string; codigo: string } {
  const leer = (ruta: string) => aligerar(readFileSync(join(RAIZ, ruta), "utf8"));
  const codigo = `(function trayectaBot(){${FUERA}\nif(window.__trayectaAbrir){window.__trayectaAbrir();return}\n${AL_DIA}\nconst EXTENSION=false;\n${DOBLE}\n${leer("marcador/pagina.js")}\n${leer("marcador/cvlac.js")}\n${leer("marcador/marcador.js")}\n})()`;
  const version = createHash("sha256").update(codigo).digest("hex").slice(0, 8);
  return { version, codigo: `// Generado por scripts/armar-marcador.ts. No se edita a mano.\nexport const MARCADOR = ${JSON.stringify(codigo.replaceAll("__VERSION__", version))};\n` };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const { version, codigo } = armar();
  writeFileSync(DESTINO, codigo);
  writeFileSync(DESTINO_EXTENSION, armarExtension());
  // Aparte: la pantalla la compara sin cargar el botón entero.
  writeFileSync(DESTINO_VERSION, `// Generado por scripts/armar-marcador.ts. No se edita a mano.\nexport const VERSION_MARCADOR = ${JSON.stringify(version)};\nexport const ARRANQUE = ${JSON.stringify(ARRANQUE)};\n`);
  console.log("Listo: src/features/cvlac/marcador.generado.ts");
}
