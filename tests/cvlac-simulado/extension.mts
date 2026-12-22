import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { chromium } from "playwright-core";

import { cerrar, comprobar, CvlacSimulado, paqueteDePrueba } from "./simulador.mts";

/** La extensión de verdad, cargada en el navegador, con Trayecta y CvLAC simulados. Nadie toca nada en CvLAC. */
const carpeta = join(process.cwd(), "extension");
const contexto = await chromium.launchPersistentContext(mkdtempSync(join(tmpdir(), "trayecta-")), {
  channel: process.env.NAVEGADOR ?? "msedge",
  headless: true,
  args: [`--disable-extensions-except=${carpeta}`, `--load-extension=${carpeta}`,
    // La pestaña que abre la extensión carga antes de que la prueba pueda simularla: así nunca llega al CvLAC real.
    "--host-resolver-rules=MAP scienti.minciencias.gov.co ~NOTFOUND",
  ],
  ignoreDefaultArgs: ["--disable-extensions"],
});
const cvlac = new CvlacSimulado();
await cvlac.conectar(contexto);
await contexto.route("http://localhost:3100/**", (r) => r.fulfill({ contentType: "text/html", body: "<h1>Trayecta</h1>" }));
if (!contexto.serviceWorkers().length) await contexto.waitForEvent("serviceworker", { timeout: 10000 });
const errores: string[] = [];
contexto.on("page", (x) => x.on("pageerror", (e) => errores.push(e.message)));
const INICIO = "https://scienti.minciencias.gov.co/cvlac/EnRecursoHumano/inicio.do";
const deCvlac = () => contexto.pages().filter((x) => x.url().includes("scienti."));

// Trayecta envía la lista, con sus PDF; la extensión abre CvLAC.
const paquete = paqueteDePrueba();
const web = paquete.elementos.find((e) => e.clase === "web")!;
web.soportes = ["certificacion-alianza.pdf", "wireframe.pdf"].map((nombre) => ({ nombre, tipoMime: "application/pdf", tamano: 600, base64: Buffer.from(nombre).toString("base64") }));
const t = await contexto.newPage();
await t.goto("http://localhost:3100/copiar");
await t.evaluate("window.oidos=[];window.addEventListener('message',e=>e.data?.de==='extension-trayecta'&&window.oidos.push(e.data));window.postMessage({de:'trayecta',accion:'hola'},location.origin)");
const oyo = (accion: string) => t.waitForFunction(`window.oidos.some(x=>x.accion===${JSON.stringify(accion)})`, null, { timeout: 8000 }).then(() => true, () => false);
comprobar("Trayecta la reconoce", await oyo("presente"));

const suelta = await contexto.newPage();
await suelta.goto(INICIO);
await suelta.waitForTimeout(3600);
comprobar("sin nada por llevar, no aparece", (await suelta.locator("#trayecta-panel").count()) === 0);
await suelta.close();

const enviar = (x: object) => t.evaluate(`window.postMessage({de:"trayecta",accion:"enviar",paquete:${JSON.stringify(x)}},location.origin)`);
cvlac.sesion = false;
const [p] = await Promise.all([contexto.waitForEvent("page"), enviar(paquete)]);
const panel = p.locator("#trayecta-panel section");
const boton = (texto: string) => panel.getByRole("button", { name: texto, exact: true });
const ve = async (texto: string) => {
  await panel.getByText(texto).first().waitFor({ timeout: 9000 }).catch(() => {});
  comprobar(`muestra «${texto}»`, (await panel.getByText(texto).count()) > 0, await panel.innerText().catch(() => ""));
};
await p.waitForURL(/scienti|chrome-error/).catch(() => {});
await p.goto("https://scienti.minciencias.gov.co/cvlac/Login/pre_s_login.do");
await ve("Inicia sesión en CvLAC");
cvlac.sesion = true;
await p.goto(INICIO);
await ve("4 por llevar");
await boton("Empezar").click();
await boton("Llenar el formulario").click();
await ve("datos llenos");
comprobar("llena el artículo", (await p.locator("[name=txt_nme_prod]").inputValue()).startsWith("Alertas tempranas"));
comprobar("no guarda por su cuenta", cvlac.guardados === 0);
await p.click("#guardar");
await ve("Ya hay uno con ese nombre");
comprobar("Trayecta se entera", await oyo("resultado"));
await boton("Es este").click();
await ve("Faltan 2 integrantes");
await panel.getByLabel("Papel de Ejemplo, Luis").selectOption({ label: "Ponente" });
const [ventana] = await Promise.all([contexto.waitForEvent("page"), panel.locator(".dato", { hasText: "Ejemplo, Luis" }).getByRole("button", { name: "Agregar" }).click()]);
await ve("Quedó lleno en la ventana de CvLAC");
comprobar("llena al integrante", (await ventana.locator("#cod").inputValue()) === "0001");
comprobar("las ventanas de CvLAC no llevan panel", (await ventana.locator("#trayecta-panel").count()) === 0);
await ventana.click("#guardar");
await ve("Falta un integrante");
await boton("Seguir sin ellos").click();

// Cerrarlo lo quita también en las páginas siguientes.
await boton("Llenar el formulario").waitFor();
await panel.getByRole("button", { name: "Cerrar" }).click();
await p.goto(INICIO);
await p.waitForTimeout(1500);
comprobar("si se cierra, no vuelve a aparecer", (await p.locator("#trayecta-panel").count()) === 0);

// Llevar otra cosa reutiliza la pestaña que ya está abierta.
await enviar({ ...paquete, creadoEn: "2026-02-02T00:00:00.000Z", elementos: [web, paquete.elementos.at(-1)!] });
await ve("2 por llevar");
comprobar("no abre otra pestaña de CvLAC", deCvlac().filter((x) => !x.isClosed()).length === 1, deCvlac().map((x) => x.url()));
await boton("Empezar").click();
await boton("Llenar el formulario").click();
await ve("datos llenos");
const puesto = (id: string) => p.locator(id).evaluate((el) => (el as HTMLInputElement).files?.[0]?.name);
comprobar("adjunta los dos PDF", (await puesto("#archivo1")) === "certificacion-alianza.pdf" && (await puesto("#archivo3")) === "wireframe.pdf");
await boton("Dejar para después").click();
await ve("Toca un campo en CvLAC y luego Insertar.");
await boton("Ya lo guardé en CvLAC").click();
await ve("1 registro quedó en CvLAC");
await boton("Volver a Trayecta").click();
await p.reload();
await p.waitForTimeout(3600);
comprobar("al terminar borra la lista y descansa", (await p.locator("#trayecta-panel").count()) === 0);
comprobar("vuelve a la pestaña de Trayecta, sin abrir otra", contexto.pages().filter((x) => x.url().includes("localhost:3100")).length === 1);
comprobar("guardó dos veces, y siempre la persona", cvlac.guardados === 2, cvlac.guardados);
comprobar("sin errores en la página", !errores.length, errores);
await contexto.close();
cerrar();
