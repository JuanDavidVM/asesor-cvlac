import type { BrowserContext, Route } from "playwright-core";

import { armarPaquete, elementoDeCarga, type Paquete } from "@/features/cvlac/paquete";

/**
 * Copia mínima de los formularios de CvLAC, con los nombres de campo reales y
 * datos ficticios. Nada sale a internet: el navegador recibe estas páginas en
 * lugar de las de MinCiencias.
 */
export class CvlacSimulado {
  sesion = true;
  guardados = 0;
  /** Lo que quedó escrito en cada ficha, para comprobar que se guardó completo. */
  fichas: Record<number, string> = {};
  /** Un dato que CvLAC pierde al guardar, para ver que el bot lo nota. */
  pierde = "";
  integrantes: string[] = [];
  adjuntos: string[] = [];
  listas: Record<string, { cod: number; titulo: string }[]> = {
    EnProdArticulo: [{ cod: 11, titulo: "Un artículo viejo sobre redes" }],
    EnEventoCientifico: [{ cod: 21, titulo: "Congreso Ficticio de Semilleros 2025" }],
    DesarrolloWeb: [],
  };

  async conectar(contexto: BrowserContext) {
    await contexto.route(/scienti\.minciencias\.gov\.co/, (r) => this.responder(r));
  }

  private async responder(r: Route) {
    const url = new URL(r.request().url());
    const [, , modulo = "", accion = ""] = url.pathname.split("/");
    const html = (cuerpo: string) =>
      r.fulfill({ contentType: "text/html; charset=iso-8859-1", body: Buffer.from(`<!doctype html><html><body>${cuerpo}</body></html>`, "latin1") });
    if (!this.sesion || modulo === "Login") return html('<h1>Bienvenido a CvLAC</h1><input type="password" id="txt_contrasena">');
    if (r.request().method() === "POST") {
      this.guardados++;
      const datos = new URLSearchParams(r.request().postData() ?? "");
      if (accion === "integrante.do") {
        this.integrantes.push(`${datos.get("names")}, ${[...datos.keys()].find((k) => k.startsWith("tpo_part")) ?? "sin papel"}`);
        return html("<script>window.close()</script>La transacción fue realizada con éxito");
      }
      this.fichas[100 + this.guardados] = [...datos.entries()].filter(([k]) => k !== this.pierde).map(([, v]) => v).join(" | ");
      const titulo = datos.get("txt_nme_prod") ?? datos.get("txt_nme_evento") ?? "";
      this.listas[modulo]!.push({ cod: 100 + this.guardados, titulo });
      return html(`<div id="bodyPrincipal"><h1>Ana Ficticia</h1></div><p>Guardado</p>`);
    }
    const marco = (dentro: string) => html(`<div id="bodyPrincipal"><h1>Ana Ficticia</h1></div><nav><a href="#">Software</a></nav>${dentro}`);
    if (accion === "all.do") {
      const clave = modulo === "EnEventoCientifico" ? "cod_evento" : "cod_producto";
      return marco(
        `<select name="maxRows"><option value="15" selected>15</option><option value="100">100</option></select><table>${this.listas[modulo]!.map((x) => `<tr><td>${x.titulo}</td><td>2025</td><td><a href="query.do?${clave}=${x.cod}">Ver</a></td></tr>`).join("")}</table>`,
      );
    }
    if (accion === "query.do") {
      const cod = Number(url.searchParams.get("cod_evento") ?? url.searchParams.get("cod_producto"));
      const titulo = this.listas[modulo]!.find((x) => x.cod === cod)?.titulo ?? "";
      return marco(`<h2>${titulo}</h2><p>${this.fichas[cod] ?? ""}</p><h3>Personas vinculadas</h3><table>${this.integrantes.map((x) => `<tr><td>${x}</td></tr>`).join("")}</table><a href="#" onclick="window.open('integrante.do');return false">Registrar integrante</a>`);
    }
    if (accion === "integrante.do")
      return html(`<form method="post" action="integrante.do"><input id="cod" name="cod"><input id="names" name="names">${["ponente", "ponenteMag", "organizador", "asistente"].map((x) => `<input type="checkbox" name="tpo_part_${x}">`).join("")}<a href="javascript:void(window.open('/cvlac/EnRecursoHumanoOtro/lista.do','x'))">Buscar</a><button id="guardar">Guardar</button></form>`);
    if (modulo === "EnRecursoHumanoOtro")
      return html(`<table><tr><td>Luis Ejemplo Mora</td><td><a href="javascript:addRh('0001','Luis Ejemplo Mora')">Agregar</a></td></tr><tr><td>Luis Otro</td><td><a href="javascript:addRh('0002','Luis Otro Más')">Agregar</a></td></tr></table>`);
    if (accion === "create.do") return marco(`<form method="post" action="create.do">${FORMULARIOS[modulo]}<button id="guardar">Guardar</button></form>`);
    return marco("<p>Inicio</p>");
  }
}

const opciones = (...o: (string | [string, string])[]) => `<option value=""></option>${o.map((x) => (Array.isArray(x) ? `<option value="${x[0]}">${x[1]}</option>` : `<option>${x}</option>`)).join("")}`;
const MESES = opciones(...["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"].map((m, i): [string, string] => [String(i + 1), m]));
const FECHA = `<select name="nro_ano_presenta" id="nro_ano_presenta">${opciones("2024", "2025", "2026")}</select><select name="nro_mes_presenta" id="nro_mes_presenta">${MESES}</select>`;
const IDIOMA = `<select name="sgl_idioma">${opciones(["ES", "Español"], ["EN", "Inglés"])}</select>`;
const CIUDAD = `<a href="#" onclick="return !window.open('ubicacion.do')">seleccionar</a><input name="cod_municipio_text">`;
const FORMULARIOS: Record<string, string> = {
  EnProdArticulo: `${["111", "112", "113", "114"].map((v) => `<input type="radio" name="cod_tipo_producto" value="${v}">`).join("")}<input name="txt_nme_prod" maxlength="60">${FECHA}<input name="txt_pagina_inicial"><input name="txt_pagina_final"><input name="txt_volumen_revista"><input name="txt_fasciculo_revista">${IDIOMA}<select id="medio">${opciones(["I", "Papel"], ["H", "Electrónico"])}</select><input id="url"><input id="doi"><a href="#" onclick="searchRevista()">revista</a><input name="cod_revista">`,
  EnEventoCientifico: `<input name="txt_nme_evento"><select name="tpo_evento">${opciones(["CG", "Congreso"], ["TA", "Taller"], ["OT", "Otro"])}</select><select name="tpo_clasificacion">${opciones(["N", "Nacional"], ["I", "Internacional"])}</select><input id="dta_inicioString" readonly><input id="dta_finString" readonly><input name="txt_lugar">${CIUDAD}<input type="checkbox" name="tpo_part_ponente"><input type="checkbox" id="chkPresentacion_trabajo"><select name="tpo_presentacion_trabajo">${opciones(["2J6", "Ponencia"])}</select><input name="txt_nme_presentacion_trabajo"><input id="dta_presentPresTrabString" readonly>${IDIOMA}<input name="txt_nme_institucion"><input name="id_institucion">`,
  DesarrolloWeb: `<input id="txt_nme_prod" name="txt_nme_prod">${FECHA}<input id="txt_medio_verific"><select id="cod_proyecto">${opciones(["7", "Proyecto ficticio"])}</select>${["txt_descripcion_publico", "txt_conceptual_formato", "txt_descripcion_genero", "txt_integracion_usuario", "txt_wireframe", "txt_lineamiento_concep", "txt_referentes_creati", "txt_caracter_tecnicas", "txt_estructu_narrativa"].map((i) => `<textarea id="${i}"></textarea>`).join("")}${CIUDAD}<div class="ui-dialog"><input type="file" id="archivo1"><button type="button">Enviar</button></div><div class="ui-dialog"><input type="file" id="archivo3"><button type="button">Enviar</button></div>`,
};

const uuid = (n: number) => `00000000-0000-4000-8000-00000000000${n}`;
const pdf = (bytes: number) => ({ nombre: "certificado.pdf", tipoMime: "application/pdf", tamano: bytes, base64: Buffer.alloc(Math.min(bytes, 2000), "a").toString("base64") });

export function paqueteDePrueba(): Paquete {
  const web = Object.fromEntries(
    ["descripcionPublico", "conceptualizacionFormato", "descripcionGenero", "integracionUsuario", "wireframe", "lineamientos", "referentes", "caracteristicasTecnicas", "estructuraNarrativa"].map((k) => [k, `Texto de ${k}`]),
  );
  const evento = { id: uuid(9), tipo: "evento_cientifico", titulo: "Congreso Ficticio de Semilleros 2025", campos: { titulo: "Congreso Ficticio de Semilleros 2025", ciudad: "Cali", roles: "Ponente", tipoEvento: "Congreso", ambito: "Nacional", fechaInicio: "2025-05-05", fechaFin: "2025-05-07", integrantes: "Ficticia, Ana\nEjemplo, Luis\nMuestra, Rosa" } };
  return armarPaquete(
    [
      elementoDeCarga({ id: uuid(1), tipo: "articulo", titulo: "Alertas tempranas — “primer semestre”", campos: { titulo: "Alertas tempranas — “primer semestre”", revista: "Revista Ficticia", issn: "1234-5678", fecha: "2025-08", tipoArticulo: "Completo", volumen: "3", paginaInicial: "10", paginaFinal: "22", idioma: "Español", medioDivulgacion: "Electrónico" } }),
      elementoDeCarga({ id: uuid(2), tipo: "evento_presentacion", titulo: "Semilleros que enseñan", campos: { titulo: "Semilleros que enseñan", dentro: evento.titulo, subtipo: "Ponencia", idioma: "Español" } }, [], evento),
      elementoDeCarga({ id: uuid(3), tipo: "desarrollo_web", titulo: "Un sitio para semilleros", campos: { titulo: "Un sitio para semilleros", medioVerificacion: "https://ejemplo.test", fecha: "2026-02", proyecto: "Proyecto ficticio", ...web } }, [pdf(1000), { ...pdf(3 * 1024 * 1024), nombre: "wireframe.pdf" }]),
      elementoDeCarga({ id: uuid(4), tipo: "software", titulo: "Trayecta Lite", campos: { titulo: "Trayecta Lite", institucionFinanciadora: "Institución Ficticia", fecha: "2025-01", analisis: "Ordena productos" } }),
    ].flatMap((e) => e ?? []),
    "2026-01-01T00:00:00.000Z",
  );
}

let fallas = 0;
export function comprobar(que: string, bien: boolean, detalle?: unknown) {
  if (!bien) fallas++;
  console.log(`${bien ? "bien " : "FALLA"} ${que}${bien || detalle === undefined ? "" : `: ${JSON.stringify(detalle)}`}`);
}
export function cerrar() {
  console.log(fallas ? `${fallas} fallas` : "Todo bien");
  process.exitCode = fallas ? 1 : 0;
}
