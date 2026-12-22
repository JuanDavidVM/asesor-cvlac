import { chromium } from "playwright-core";

import { MARCADOR } from "@/features/cvlac/marcador.generado";

import { cerrar, comprobar, CvlacSimulado, paqueteDePrueba } from "./simulador.mts";

/** El marcador «Llenar con Trayecta», de punta a punta, con Trayecta y CvLAC simulados. */
const INICIO = "https://scienti.minciencias.gov.co/cvlac/EnRecursoHumano/inicio.do";
const TRAYECTA = "https://trayecta.test";
const CODIGO = MARCADOR.replaceAll("__ORIGEN__", TRAYECTA);
const navegador = await chromium.launch({ channel: process.env.NAVEGADOR ?? "msedge" });
const contexto = await navegador.newContext();
const cvlac = new CvlacSimulado();
await cvlac.conectar(contexto);
await contexto.route(`${TRAYECTA}/**`, (r) => r.fulfill({ contentType: "text/html", body: "<h1>Trayecta</h1>" }));
const errores: string[] = [];
contexto.on("page", (x) => x.on("pageerror", (e) => errores.push(e.message)));

// Trayecta abre CvLAC y responde como lo hace la app.
const paquete = paqueteDePrueba();
paquete.elementos.push({ ...paquete.elementos[0]!, id: "00000000-0000-4000-8000-000000000008", titulo: "Un artículo viejo sobre redes", enLista: "Un artículo viejo sobre redes" });
const t = await contexto.newPage();
await t.goto(TRAYECTA);
cvlac.sesion = false;
const [p0] = await Promise.all([
  contexto.waitForEvent("page"),
  // En texto: el compilador de las pruebas añade ayudas que la página no tiene.
  t.evaluate(`(() => {
    const w = window.open(${JSON.stringify(INICIO)}, "cvlac-de-trayecta");
    window.hechos = [];
    const pdf = (nombre) => ({ nombre, tipoMime: "application/pdf", tamano: 600, base64: btoa(nombre.repeat(20)) });
    window.addEventListener("message", (e) => {
      if (e.source !== w || e.data?.de !== "marcador-cvlac") return;
      const responder = (m) => w.postMessage({ de: "trayecta", ...m }, e.origin);
      if (e.data.accion === "codigo") responder({ accion: "codigo", codigo: ${JSON.stringify(CODIGO)} });
      if (e.data.accion === "lista") responder({ accion: "lista", paquete: ${JSON.stringify(paquete)} });
      if (e.data.accion === "archivos") responder({ accion: "archivos", id: e.data.id, soportes: [pdf("certificacion-alianza.pdf"), pdf("wireframe.pdf")] });
      if (e.data.accion === "hecho") window.hechos.push(e.data.id);
    });
  })()`),
]);
await p0.waitForLoadState();

// Un solo toque, con un botón viejo en la barra: corre el código de hoy y todo sigue en esta pestaña.
await p0.evaluate(CODIGO.replace("Inicia sesión en CvLAC", "Texto viejo").replace(/accion:"codigo",version:"\\w+"/, 'accion:"codigo",version:"vieja"'));
const p = (await (await p0.waitForSelector("#trayecta-marco")).contentFrame())!;
const panel = p.locator("#trayecta-panel section");
const boton = (texto: string) => panel.getByRole("button", { name: texto, exact: true });
const ve = async (texto: string) => {
  await panel.getByText(texto).first().waitFor({ timeout: 9000 }).catch(() => {});
  comprobar(`muestra «${texto}»`, (await panel.getByText(texto).count()) > 0, await panel.innerText().catch(() => ""));
};
await ve("Inicia sesión en CvLAC");
await ve("Apenas entres, sigo solo");
comprobar("el cuadro no usa la letra de la página", /Segoe|system-ui/.test(await panel.evaluate((e) => getComputedStyle(e).fontFamily)));
cvlac.sesion = true;
await p.goto(INICIO);

// Trae la lista sin portapapeles y la compara completa antes de empezar.
await ve("4 por llevar");
await ve("Uno ya está");
await boton("Empezar").click();

// 1. Artículo: se llena, la persona guarda y el bot nota el dato que CvLAC perdió.
await boton("Llenar el formulario").click();
await ve("datos llenos");
const articulo = await p.evaluate(() => ({
  titulo: (document.getElementsByName("txt_nme_prod")[0] as HTMLInputElement).value,
  anio: (document.getElementsByName("nro_ano_presenta")[0] as HTMLSelectElement).value,
  mes: (document.getElementsByName("nro_mes_presenta")[0] as HTMLSelectElement).value,
  medio: (document.getElementById("medio") as HTMLSelectElement).value,
}));
comprobar("llena el artículo y cambia los símbolos que CvLAC daña", articulo.titulo === 'Alertas tempranas - "primer semestre"' && articulo.anio === "2025" && articulo.mes === "8" && articulo.medio === "H", articulo);
await p.waitForTimeout(600);
comprobar("no guarda por su cuenta", cvlac.guardados === 0);
cvlac.pierde = "txt_volumen_revista";
await p.click("#guardar");
await ve("Quedó guardado, pero míralo");
comprobar("dice cuál dato falta, y solo ese", (await panel.locator("li").allInnerTexts()).join() === "Volumen", await panel.innerText());
cvlac.pierde = "";
await boton("Está bien, seguir").click();

// 2. El evento ya existía: no lo repite, pero agrega a quien falta.
await ve("Ya hay uno con ese nombre");
await boton("Es este").click();
await ve("Faltan 2 integrantes");
comprobar("no se propone a la propia persona", !(await panel.innerText()).includes("Ficticia, Ana"));
await panel.getByLabel("Papel de Ejemplo, Luis").selectOption({ label: "Ponente" });
const [ventana] = await Promise.all([contexto.waitForEvent("page"), panel.locator(".dato", { hasText: "Ejemplo, Luis" }).getByRole("button", { name: "Agregar" }).click()]);
await ve("Quedó lleno en la ventana de CvLAC");
comprobar("lo encuentra en la lista de coautores y marca su papel", (await ventana.locator("#cod").inputValue()) === "0001" && (await ventana.locator("[name=tpo_part_ponente]").isChecked()));
comprobar("no guarda al integrante por su cuenta", cvlac.integrantes.length === 0);
await ventana.click("#guardar");
await ve("Falta un integrante");
await panel.getByLabel("Papel de Muestra, Rosa").selectOption({ label: "Asistente" });
await panel.getByRole("button", { name: "Agregar" }).click();
await ve("No está en tu lista de coautores");
await boton("Volver a los integrantes").click();
await ve("Falta un integrante");
await boton("Seguir sin ellos").click();

// 3. Desarrollo web: adjunta los dos PDF. La sesión se cae a la mitad y el avance se conserva.
await boton("Llenar el formulario").waitFor();
cvlac.sesion = false;
await p.evaluate("location.reload()");
await ve("Apenas entres, sigo solo");
cvlac.sesion = true;
await p.goto(INICIO);
await ve("Un sitio para semilleros");
await boton("Llenar el formulario").click();
await ve("datos llenos");
comprobar("llena los textos largos", (await p.locator("#txt_wireframe").inputValue()) === "Texto de wireframe");
const puesto = (id: string) => p.locator(id).evaluate((el) => (el as HTMLInputElement).files?.[0]?.name);
comprobar("adjunta cada PDF en su lugar", (await puesto("#archivo1")) === "certificacion-alianza.pdf" && (await puesto("#archivo3")) === "wireframe.pdf", [await puesto("#archivo1"), await puesto("#archivo3")]);
await boton("Dejar para después").click();

// 4. Software: se inserta donde está el cursor.
await ve("Toca un campo en CvLAC y luego Insertar.");
await boton("Señalarlo en el menú").click();
await ve("Está señalado en el menú.");
await p.locator("#txt_medio_verific").focus();
await panel.getByRole("button", { name: "Insertar" }).first().click();
await p.waitForTimeout(300);
comprobar("inserta en el campo tocado", (await p.locator("#txt_medio_verific").inputValue()) === "Trayecta Lite", await p.locator("#txt_medio_verific").inputValue());
await boton("Ya lo guardé en CvLAC").click();
await ve("4 registros quedaron en CvLAC");
const hechos = await t.evaluate(() => (window as unknown as { hechos: string[] }).hechos);
comprobar("Trayecta se entera sola de los cuatro", new Set(hechos).size === 4, hechos);
comprobar("no abrió ninguna pestaña de más", contexto.pages().filter((x) => !x.isClosed() && !x.url().includes("integrante.do")).length === 2, contexto.pages().map((x) => x.url()));
comprobar("guardó dos veces, y siempre la persona", cvlac.guardados === 2, cvlac.guardados);
comprobar("sin errores en la página", !errores.length, errores);
await navegador.close();
cerrar();
