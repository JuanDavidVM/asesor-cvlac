// Generado por scripts/armar-marcador.ts desde marcador/. No se edita a mano.
(() => {
if (window.__trayectaAbrir) return;
const EXTENSION = true;
const chrome={runtime:{id:"marcador",onMessage:{addListener:(f)=>{window.__trayectaOir=f}}},storage:{local:{get:async()=>{try{return JSON.parse(localStorage.getItem("trayecta-ayuda"))??{}}catch{return{}}},set:async(o)=>{try{localStorage.setItem("trayecta-ayuda",JSON.stringify(o))}catch{}}}}};
/**
 * Corre en el mundo de la página de CvLAC, donde viven sus funciones. Hace solo
 * lo que está en esta lista: abrir buscadores y avisar a sus listas múltiples.
 */
(() => {
  const ACCIONES = {
    institucion: () => window.buscarInstitucion?.("id_institucion", "txt_nme_institucion", "T"),
    alianza: () => window.mostrarDialogoAlianza?.(),
    wireframe: () => window.mostrarDialogoWire?.(),
    publico: () => window.jQuery?.("#txt_publico_obj").multiselect?.("refresh"),
  };
  document.addEventListener("trayecta:pagina", (e) => {
    if (Object.hasOwn(ACCIONES, e.detail)) ACCIONES[e.detail]();
  });
})();

/**
 * Llena los formularios de CvLAC. Corre dentro de la sesión que la persona ya
 * abrió: no ve la contraseña, no lee cookies y NUNCA envía un formulario de
 * producto. Guardar lo presiona siempre la persona.
 *
 * Los nombres de los campos salen de la documentación del bot original.
 */
(() => {
  const VERDE = "#12805c";
  const AMBAR = "#c77700";
  const PUBLICO = ["Juvenil", "Adulto"];
  const ROLES = [
    [/magistral/, "tpo_part_ponenteMag"],
    [/ponente|expositor|conferencista|autor/, "tpo_part_ponente"],
    [/organiza/, "tpo_part_organizador"],
    [/asist/, "tpo_part_asistente"],
    [/compil/, "tpo_part_compiladorMem"],
    [/traduc/, "tpo_part_TradSimult"],
  ];
  const TEXTOS_WEB = {
    publico: "txt_descripcion_publico",
    formato: "txt_conceptual_formato",
    genero: "txt_descripcion_genero",
    integracion: "txt_integracion_usuario",
    wireframe: "txt_wireframe",
    lineamientos: "txt_lineamiento_concep",
    referentes: "txt_referentes_creati",
    caracteristicas: "txt_caracter_tecnicas",
    estructura: "txt_estructu_narrativa",
  };
  /** Ciudades cuyo departamento se conoce. En las demás lo elige la persona. */
  const DEPARTAMENTO = { cali: "valle del cauca", "santiago de cali": "valle del cauca", bogota: "bogota", "bogota d c": "bogota" };

  const $ = (s, raiz = document) => raiz.querySelector(s);
  const normal = (s) =>
    String(s ?? "")
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, " ")
      .trim();
  const espera = (ms) => new Promise((r) => setTimeout(r, ms));
  const enPagina = (accion) => document.dispatchEvent(new CustomEvent("trayecta:pagina", { detail: accion }));
  async function hasta(prueba, ms = 15000) {
    const fin = Date.now() + ms;
    for (;;) {
      const r = prueba();
      if (r) return r;
      if (Date.now() > fin) return null;
      await espera(150);
    }
  }

  // ---------- Marcar y llenar ----------

  function marcar(el, bien) {
    if (!el) return;
    el.style.outline = `3px solid ${bien ? VERDE : AMBAR}`;
    el.style.outlineOffset = "2px";
    el.dataset.trayecta = bien ? "listo" : "falta";
  }
  function avisarCambio(el) {
    for (const t of ["input", "change", "blur"]) el.dispatchEvent(new Event(t, { bubbles: true }));
  }

  /** Reúne lo que pasó con cada dato, para mostrarlo en el panel. */
  class Informe {
    datos = [];
    anotar(etiqueta, el, estado, nota = "") {
      marcar(el, estado === "listo");
      this.datos.push({ etiqueta, estado, nota });
      return estado === "listo";
    }
    texto(etiqueta, el, valor) {
      if (!el) return this.anotar(etiqueta, null, "falta", "CvLAC no muestra este campo");
      if (!valor) return this.anotar(etiqueta, el, "falta", "Vacío en Trayecta");
      const tope = el.maxLength > 0 ? el.maxLength : Infinity;
      el.removeAttribute("readonly");
      el.value = valor.slice(0, tope);
      avisarCambio(el);
      if (valor.length > tope) return this.anotar(etiqueta, el, "falta", `CvLAC admite ${tope} caracteres: quedó cortado`);
      return this.anotar(etiqueta, el, "listo");
    }
    /** Elige por el texto que muestra CvLAC. Sin una coincidencia clara, elige la persona. */
    opcion(etiqueta, el, valor, { codigo } = {}) {
      if (!el) return this.anotar(etiqueta, null, "falta", "CvLAC no muestra este campo");
      if (!valor) return this.anotar(etiqueta, el, "falta", "Vacío en Trayecta");
      const buscado = normal(valor);
      const todas = [...el.options].filter((o) => o.value);
      const iguales = todas.filter((o) => normal(o.text) === buscado);
      const parecidas = todas.filter((o) => normal(o.text).startsWith(buscado));
      const elegida = iguales[0] ?? (parecidas.length === 1 ? parecidas[0] : null) ?? todas.find((o) => o.value === codigo);
      if (!elegida) return this.anotar(etiqueta, el, "falta", `Elige «${valor}» en la lista`);
      el.value = elegida.value;
      avisarCambio(el);
      return this.anotar(etiqueta, el, "listo");
    }
  }
  const nombre = (n, i = 0) => document.getElementsByName(n)[i] ?? null;
  const porId = (id) => document.getElementById(id);

  /** Ciudad y revista se eligen en una ventana de CvLAC: la abre la persona y aquí se le deja buscado. */
  async function conVentana(informe, etiqueta, enlace, valor, ayuda, lleno) {
    if (!enlace) return informe.anotar(etiqueta, null, "falta", "CvLAC no muestra este campo");
    if (!valor) return informe.anotar(etiqueta, enlace, "falta", "Vacío en Trayecta");
    const { ayuda: previa } = await chrome.storage.local.get("ayuda");
    await chrome.storage.local.set({ ayuda: { ...previa, ...ayuda } });
    informe.datos.push({ etiqueta, estado: "tocar", nota: `Toca el enlace marcado para elegir «${valor}»`, campo: lleno });
    marcar(enlace, false);
  }

  async function llenarEvento(v, tipo) {
    const i = new Informe();
    const deTaller = tipo === "taller";
    i.texto("Nombre del evento", nombre("txt_nme_evento"), deTaller ? v.nombre : v.evento);
    i.opcion("Tipo de evento", nombre("tpo_evento"), deTaller ? (/taller/i.test(v.tipo ?? "") ? "Taller" : "Otro") : v.claseEvento);
    i.opcion("Ámbito", nombre("tpo_clasificacion"), v.ambito);
    i.texto("Fecha de inicio", porId("dta_inicioString"), v.inicio);
    i.texto("Fecha de fin", porId("dta_finString"), v.fin);
    if (v.lugar) i.texto("Lugar", nombre("txt_lugar"), v.lugar);
    await conVentana(i, "Ciudad", $("a[onclick*='ubicacion.do']"), v.ciudad, { ciudad: v.ciudad }, "cod_municipio_text");
    if (!deTaller) {
      const rol = ROLES.find(([p]) => p.test(normal(v.participacion)));
      const casilla = rol && nombre(rol[1]);
      if (casilla) {
        if (!casilla.checked) casilla.click();
        i.anotar("Tu participación", casilla, "listo");
      } else i.anotar("Tu participación", null, "falta", `Marca «${v.participacion ?? "tu rol"}»`);
      await llenarProducto(i, v);
    }
    if (v.institucion) {
      const lista = nombre("tpo_vinculacion_inst");
      if (v.rolInstitucion) i.opcion("Papel de la institución", lista, v.rolInstitucion);
      enPagina("institucion");
      const campo = await hasta(() => porId("txt_nombre"), 6000);
      if (campo) {
        campo.value = v.institucion;
        avisarCambio(campo);
        porId("botonEnviar")?.click();
      }
      i.datos.push({ etiqueta: "Institución", estado: "tocar", nota: `Elige «${v.institucion}» y su sede en el buscador`, campo: "id_institucion" });
    } else i.anotar("Institución", nombre("txt_nme_institucion"), "falta", "Vacía en Trayecta");
    return i.datos;
  }

  async function llenarProducto(i, v) {
    const poster = v.claseProducto === "Póster";
    const casilla = porId(poster ? "chkPoster" : "chkPresentacion_trabajo");
    if (!casilla) return i.anotar("Tu presentación", null, "falta", "CvLAC no muestra este campo");
    if (!casilla.checked) casilla.click();
    await espera(400);
    if (!poster) i.opcion("Clase de presentación", nombre("tpo_presentacion_trabajo"), v.claseProducto ?? "Ponencia");
    i.texto("Título de la presentación", nombre(poster ? "txt_nme_poster" : "txt_nme_presentacion_trabajo"), v.titulo);
    // Sin la fecha de la presentación se propone el primer día del evento, y se avisa.
    if (i.texto("Fecha de la presentación", porId(poster ? "dta_presentPosterString" : "dta_presentPresTrabString"), v.presentacion ?? v.inicio) && !v.presentacion) i.datos.at(-1).nota = "Es el primer día del evento. Cámbiala si fue otro";
    if (poster && v.lugar) i.texto("Lugar del póster", nombre("txt_nme_lugar"), v.lugar);
    i.opcion("Idioma", nombre("sgl_idioma", poster ? 1 : 0), v.idioma);
  }

  async function llenarArticulo(v) {
    const i = new Informe();
    const codigo = { Completo: "111", Corto: "112", Revisión: "113", "Caso clínico": "114" }[v.clase];
    const radio = codigo && $(`input[name=cod_tipo_producto][value='${codigo}']`);
    if (radio) {
      radio.click();
      i.anotar("Tipo de artículo", radio, "listo");
    } else i.anotar("Tipo de artículo", nombre("cod_tipo_producto"), "falta", "Elígelo en CvLAC");
    const [anio, mes] = (v.fecha ?? "").split("-");
    i.texto("Título", nombre("txt_nme_prod"), v.titulo);
    i.opcion("Año", nombre("nro_ano_presenta"), anio);
    i.opcion("Mes", nombre("nro_mes_presenta"), mes && new Date(2000, mes - 1, 1).toLocaleDateString("es", { month: "long" }), { codigo: mes && String(Number(mes)) });
    i.texto("Página inicial", nombre("txt_pagina_inicial"), v.paginaInicial);
    i.texto("Página final", nombre("txt_pagina_final"), v.paginaFinal);
    i.texto("Volumen", nombre("txt_volumen_revista"), v.volumen);
    i.texto("Fascículo", nombre("txt_fasciculo_revista"), v.fasciculo || "N/A");
    i.opcion("Idioma", nombre("sgl_idioma"), v.idioma);
    i.opcion("Medio de divulgación", $("select#medio"), v.medio, { codigo: { Papel: "I", Electrónico: "H" }[v.medio] });
    if (v.url) i.texto("Enlace", $("input#url"), v.url);
    if (v.doi && !/no aplica/i.test(v.doi)) i.texto("DOI", $("input#doi"), v.doi);
    await conVentana(i, "Revista", $("a[onclick*='searchRevista']"), v.issn, { issn: v.issn }, "cod_revista");
    if (v.ciudad) await conVentana(i, "Ciudad", $("a[onclick*='ubicacion.do']"), v.ciudad, { ciudad: v.ciudad }, "cod_municipio_text");
    return i.datos;
  }

  async function adjuntar(i, etiqueta, accion, id, archivo) {
    const campo = porId(id);
    if (!campo) return i.anotar(etiqueta, null, "falta", "CvLAC no muestra este campo");
    if (!archivo) return i.anotar(etiqueta, campo, "falta", archivo === undefined ? "Adjunta tú el PDF en este formulario" : "Elige el PDF en el panel");
    if (archivo.tamano > 2 * 1024 * 1024) return i.anotar(etiqueta, campo, "falta", "Pesa más de 2 MB, el máximo de CvLAC");
    enPagina(accion);
    await espera(300);
    const bytes = Uint8Array.from(atob(archivo.base64), (c) => c.charCodeAt(0));
    const caja = new DataTransfer();
    caja.items.add(new File([bytes], archivo.nombre, { type: "application/pdf" }));
    campo.files = caja.files;
    campo.dispatchEvent(new Event("change", { bubbles: true }));
    // Cierra el diálogo del adjunto: solo lo deja puesto en el formulario.
    const dialogo = campo.closest(".ui-dialog");
    [...(dialogo?.querySelectorAll("button") ?? [])].find((b) => normal(b.textContent) === "enviar")?.click();
    await espera(200);
    const puesto = porId(id)?.files?.[0];
    return i.anotar(etiqueta, porId(id), puesto?.size === bytes.length ? "listo" : "falta", puesto?.size === bytes.length ? archivo.nombre : "No quedó adjunto: hazlo a mano");
  }

  async function llenarWeb(v, archivos) {
    const i = new Informe();
    const [anio, mes] = (v.fecha ?? "").split("-");
    i.texto("Nombre", porId("txt_nme_prod"), v.titulo);
    i.opcion("Año", porId("nro_ano_presenta"), anio);
    i.opcion("Mes", porId("nro_mes_presenta"), mes && new Date(2000, mes - 1, 1).toLocaleDateString("es", { month: "long" }), { codigo: mes && String(Number(mes)) });
    i.texto("Medio de verificación", porId("txt_medio_verific"), v.url);
    i.opcion("Proyecto", porId("cod_proyecto"), v.proyecto);
    for (const [clave, id] of Object.entries(TEXTOS_WEB)) i.texto(porId(id)?.dataset.etiqueta ?? ETIQUETA_WEB[clave], porId(id), v[clave]);
    for (const [e, id, valor] of [["Género", "tpo_genero", v.generoLista], ["Tipo de presentación", "tpo_presentacion", v.presentacion], ["Componente digital", "tpo_componente_dig", v.componente], ["Circulación", "tpo_circulacion_prop", v.circulacion]])
      if (valor && porId(id)) i.opcion(e, porId(id), valor);
    // Lo que no venga en la lista, y el público, los decide la persona.
    for (const [id, e] of [["tpo_genero", "Género"], ["tpo_presentacion", "Tipo de presentación"], ["tpo_componente_dig", "Componente digital"], ["tpo_circulacion_prop", "Circulación"], ["txt_publico_obj", `Público (por ejemplo, ${PUBLICO.join(" o ")})`]]) {
      if (!porId(id)?.value) i.anotar(e, porId(id), "falta", "Elígelo en CvLAC");
    }
    await conVentana(i, "Ciudad", $("a[onclick*='ubicacion.do']"), v.ciudad, { ciudad: v.ciudad }, "cod_municipio_text");
    await adjuntar(i, "Certificación", "alianza", "archivo1", archivos?.certificacion);
    await adjuntar(i, "Wireframe", "wireframe", "archivo3", archivos?.wireframe);
    return i.datos;
  }
  const ETIQUETA_WEB = {
    publico: "Descripción del público",
    formato: "Conceptualización del formato",
    genero: "Descripción del género",
    integracion: "Integración del usuario",
    wireframe: "Descripción del wireframe",
    lineamientos: "Lineamientos conceptuales",
    referentes: "Referentes creativos",
    caracteristicas: "Características técnicas",
    estructura: "Estructura narrativa",
  };

  // ---------- Listado: duplicados y comprobación ----------

  function filas(doc) {
    const vistas = new Map();
    for (const a of doc.querySelectorAll("a[href*='cod_evento='], a[href*='cod_producto=']")) {
      const cod = a.getAttribute("href").match(/cod_(?:evento|producto)=(\d+)/)?.[1];
      const fila = a.closest("tr");
      if (!cod || !fila || fila.querySelector("tr")) continue;
      vistas.set(cod, { cod, ficha: a.getAttribute("href"), textos: [...fila.cells].map((c) => c.textContent.replace(/\s+/g, " ").trim()).filter(Boolean) });
    }
    return vistas;
  }

  /** Todo el listado: lo que envía el servidor más lo que la tabla muestra con 100 filas. */
  async function listado(ver = () => document, direccion = location.href) {
    const todas = new Map();
    try {
      const r = await fetch(direccion, { credentials: "same-origin" });
      const juego = /charset=([\w-]+)/i.exec(r.headers.get("content-type") ?? "")?.[1] ?? "iso-8859-1";
      const html = new TextDecoder(juego).decode(await r.arrayBuffer());
      for (const [k, f] of filas(new DOMParser().parseFromString(html, "text/html"))) todas.set(k, f);
    } catch {
      // Queda lo que se ve en pantalla.
    }
    const cuantas = ver().getElementsByName("maxRows")[0];
    if (cuantas && [...cuantas.options].some((o) => o.value === "100") && cuantas.value !== "100") {
      cuantas.value = "100";
      cuantas.dispatchEvent(new Event("change", { bubbles: true }));
      await espera(1000);
      // Si el servidor no mandó ninguna, lo más probable es que la lista esté vacía.
      await hasta(() => ver() && filas(ver()).size, todas.size ? 15000 : 2500);
      await espera(600);
    }
    for (const [k, f] of filas(ver())) todas.set(k, f);
    return { filas: [...todas.values()], cortado: Boolean(cuantas) && filas(ver()).size >= 100 };
  }

  const COMUNES = new Set("congreso internacional nacional simposio seminario encuentro taller conferencia jornada evento universidad investigacion para como desde entre sobre".split(" "));
  const claves = (s) => new Set(normal(s).split(" ").filter((p) => p.length > 3 && !COMUNES.has(p)));
  function parecido(a, b) {
    if (normal(a) === normal(b)) return "igual";
    const x = claves(a);
    const y = claves(b);
    const comunes = [...x].filter((p) => y.has(p)).length;
    return comunes >= 2 && comunes >= 0.6 * Math.min(x.size, y.size) ? "parecido" : null;
  }

  /** Abre la lista en un marco oculto, para no sacar a la persona de donde está. */
  async function listadoAparte(direccion) {
    const marco = document.createElement("iframe");
    marco.style.cssText = "position:fixed;width:1200px;height:800px;left:-3000px;top:0;visibility:hidden";
    marco.setAttribute("aria-hidden", "true");
    document.body.append(marco);
    try {
      await new Promise((listo, falla) => {
        marco.onload = listo;
        setTimeout(() => falla(new Error("CvLAC tarda en mostrar tu lista. Intenta de nuevo.")), 30000);
        marco.src = direccion;
      });
      const doc = () => marco.contentDocument;
      if (!doc()) throw new Error("No se pudo leer tu lista. Ábrela en CvLAC y vuelve a intentarlo.");
      if (doc().getElementById("txt_contrasena")) throw new Error("Tu sesión de CvLAC se cerró. Entra de nuevo.");
      return await listado(doc, direccion);
    } finally {
      marco.remove();
    }
  }

  const coinciden = (l, titulo) =>
    l.filas.flatMap((f) => {
      const grados = f.textos.map((t) => parecido(t, titulo));
      const grado = grados.includes("igual") ? "igual" : grados.includes("parecido") ? "parecido" : null;
      return grado ? [{ cod: f.cod, ficha: f.ficha, grado, titulo: f.textos.reduce((a, b) => (b.length > a.length ? b : a), "") }] : [];
    });
  async function buscar(titulo, direccion) {
    const l = await (direccion ? listadoAparte(direccion) : listado());
    return { encontrados: coinciden(l, titulo), total: l.filas.length, cortado: l.cortado };
  }

  /** CvLAC a veces guarda el PDF de otro producto: se descarga cada uno y se compara byte a byte. */
  async function revisarAdjuntos(cod, archivos) {
    const nro = document.documentElement.innerHTML.match(/Verificador\/query\.do\?nro=(\d+)/)?.[1];
    if (!nro) return "No se pudieron comprobar los PDF. Ábrelos en CvLAC";
    for (const [doc, a, que] of [["CAEPCC", archivos?.certificacion, "la certificación"], ["WEPP", archivos?.wireframe, "el wireframe"]]) {
      if (!a) continue;
      const r = await fetch(`/cvlac/DesarrolloWeb/UploadFileServlet.micupf?downfile=downfile&pathdownfile=/${nro}/PRD/${cod}/${doc}.pdf`, { credentials: "same-origin" });
      const b = new Uint8Array(await r.arrayBuffer());
      if (!r.ok || !b.length) return `Falta ${que}: adjúntalo desde el detalle en CvLAC`;
      const mio = atob(a.base64);
      if (b.length !== mio.length || b.some((x, i) => x !== mio.charCodeAt(i))) return `CvLAC tiene otro PDF en ${que}. Revísalo`;
    }
    return null;
  }

  // ---------- Guiado: insertar donde está el cursor ----------

  let ultimo = null;
  const editable = (el) => el?.matches?.("textarea, select, input:not([type]), input[type=text], input[type=url], input[type=number], input[type=email]");
  document.addEventListener("focusin", (e) => {
    if (!editable(e.target)) return;
    ultimo = e.target;
  });
  function insertar(etiqueta, valor) {
    if (!ultimo?.isConnected) return { ok: false, nota: "Toca primero el campo en CvLAC" };
    const i = new Informe();
    if (ultimo.tagName === "SELECT") i.opcion(etiqueta, ultimo, valor);
    else i.texto(etiqueta, ultimo, valor);
    return { ok: i.datos[0].estado === "listo", nota: i.datos[0].nota };
  }
  /** Señala en el menú el lugar del producto. No navega: el menú lo confirma la persona. */
  function senalarMenu(ruta) {
    const ultima = normal(ruta.split("›").at(-1));
    const enlace = [...document.querySelectorAll("a")].find((a) => normal(a.textContent) === ultima) ?? [...document.querySelectorAll("a")].find((a) => ultima.length > 5 && normal(a.textContent).includes(ultima));
    if (!enlace) return { ok: false };
    marcar(enlace, false);
    enlace.scrollIntoView({ block: "center", behavior: "smooth" });
    return { ok: true };
  }

  // ---------- Ventanas de CvLAC: ciudad y revista ----------

  async function ayudarVentana() {
    const { ayuda } = await chrome.storage.local.get("ayuda");
    if (!ayuda) return;
    if (location.pathname.includes("ubicacion.do") && ayuda.ciudad) {
      const ciudad = normal(ayuda.ciudad);
      const elegir = (el, texto) => {
        const o = el && [...el.options].find((x) => x.value && (normal(x.text) === texto || normal(x.text).startsWith(`${texto} `)));
        if (!o || el.value === o.value) return Boolean(o);
        el.value = o.value;
        el.dispatchEvent(new Event("change", { bubbles: true }));
        return true;
      };
      const depto = DEPARTAMENTO[ciudad];
      if (depto) elegir(porId("pais"), "colombia");
      if (depto) await hasta(() => elegir(porId("sel_depto"), depto), 8000);
      // Si la persona elige el departamento, la ciudad se marca en cuanto aparece.
      const puesta = await hasta(() => elegir(porId("sel_municipio"), ciudad) || (ciudad === "cali" && elegir(porId("sel_municipio"), "santiago de cali")), 120000);
      marcar(porId("sel_municipio"), Boolean(puesta));
    } else if (location.pathname.includes("searchRevista") && ayuda.issn) {
      const campo = nombre("txt_issn");
      if (campo && !campo.value) {
        campo.value = ayuda.issn;
        avisarCambio(campo);
        marcar(campo, true);
      }
    }
  }

  // ---------- Mensajes del panel ----------

  const ACCIONES = {
    estado: () => {
      const entrada = Boolean(porId("txt_contrasena"));
      return { sesion: !entrada, quien: $("#bodyPrincipal h1")?.textContent.trim() ?? null, ruta: location.pathname };
    },
    llenar: ({ elemento, archivos }) => {
      const v = elemento.valores;
      if (elemento.clase === "evento") return llenarEvento(v, elemento.tipo);
      if (elemento.clase === "articulo") return llenarArticulo(v);
      return llenarWeb(v, archivos);
    },
    /** Lo que se eligió en una ventana de CvLAC ya llegó al formulario. */
    elegidos: ({ campos }) => campos.filter((c) => (nombre(c) ?? porId(c))?.value),
    buscar: ({ titulo, lista }) => buscar(titulo, lista),
    /** Varios títulos contra un listado que se lee una sola vez. */
    buscarVarios: async ({ titulos, lista }) => {
      const l = await listadoAparte(lista);
      return titulos.map((t) => coinciden(l, t));
    },
    adjuntos: ({ cod, archivos }) => revisarAdjuntos(cod, archivos),
    insertar: ({ etiqueta, valor }) => insertar(etiqueta, valor),
    menu: ({ ruta }) => senalarMenu(ruta),
  };
  // El marcador trabaja dentro de un marco; la extensión, siempre en la página de afuera.
  if (window === window.top || window.__trayectaAcompanada) {
    chrome.runtime.onMessage.addListener((m, quien, responder) => {
      if (quien.id !== chrome.runtime.id || !Object.hasOwn(ACCIONES, m?.accion)) return;
      Promise.resolve()
        .then(() => ACCIONES[m.accion](m))
        .then((datos) => responder({ ok: true, datos }))
        .catch((e) => responder({ ok: false, nota: String(e?.message ?? e) }));
      return true;
    });
  }
  void ayudarVentana();
})();

/**
 * El bot de CvLAC: el mismo para el botón «Llenar con Trayecta» y para la
 * extensión. Trabaja en la sesión que la persona ya abrió: no pide ni ve la
 * contraseña, y nunca presiona Guardar. `cvlac.js` sabe llenar cada formulario.
 *
 * `EXTENSION` la pone el armador. La extensión vuelve a poner el bot en cada
 * página, así que arranca sola y no necesita marco.
 *
 * El botón se toca una vez. Cada formulario de CvLAC es otra página, y al cambiar de
 * página un marcador desaparece. Por eso CvLAC sigue dentro de un marco que
 * ocupa toda la pestaña: la página de afuera no se mueve y vuelve a poner el
 * panel cada vez que la de adentro carga. Se ve igual y no abre nada más.
 */
const BASE = `${location.origin}/cvlac/`;
const RUTAS = {
  evento: { lista: "EnEventoCientifico/all.do", crear: "EnEventoCientifico/create.do" },
  articulo: { lista: "EnProdArticulo/all.do", crear: "EnProdArticulo/create.do" },
  web: { lista: "DesarrolloWeb/all.do", crear: "DesarrolloWeb/create.do" },
};
const CLAVE = "trayecta";
const pedir = (mensaje) =>
  new Promise((listo, falla) => {
    window.__trayectaOir(mensaje, { id: "marcador" }, (r) => (r?.ok ? listo(r.datos) : falla(new Error(r?.nota ?? "CvLAC no respondió. Intenta de nuevo."))));
  });

let estado = null;
function recuperar() {
  try {
    estado = JSON.parse(sessionStorage.getItem(CLAVE));
  } catch {
    // Sin lista guardada, se pide.
  }
}
recuperar();
/** Alguien lo vuelve a poner en la página siguiente: no hay que pedir que lo toquen. */
const solo = () => EXTENSION || acompanado();
/** Este código corre dentro del marco y afuera hay quien lo vuelva a poner. */
const acompanado = () => Boolean(window.__trayectaAcompanada && window.parent !== window);
const guardar = () => (estado ? sessionStorage.setItem(CLAVE, JSON.stringify(estado)) : sessionStorage.removeItem(CLAVE));

// ---------- Panel ----------

const anfitrion = document.createElement("div");
anfitrion.id = "trayecta-panel";
anfitrion.style.cssText = "all:initial;position:fixed;top:16px;right:16px;z-index:2147483647";
const raiz = anfitrion.attachShadow({ mode: "open" });
raiz.innerHTML = `<style>
*{box-sizing:border-box}
section{width:min(348px,calc(100vw - 32px));max-height:calc(100vh - 32px);overflow:auto;padding:20px;border-radius:24px;background:#fff;color:#0a1628;font:400 15px/1.5 "Segoe UI",system-ui,-apple-system,Roboto,sans-serif;text-align:left;box-shadow:0 24px 70px rgb(10 22 40/.3),0 2px 8px rgb(10 22 40/.12);animation:entra .35s cubic-bezier(.2,.8,.2,1)}
section>*:not(header){animation:sube .35s cubic-bezier(.2,.8,.2,1)}
@keyframes entra{from{opacity:0;transform:translateY(-10px) scale(.98)}}@keyframes sube{from{opacity:0;transform:translateY(6px)}}@keyframes gira{to{transform:rotate(1turn)}}
header{display:flex;align-items:center;gap:10px;margin:0 0 16px;font-size:14px;font-weight:600}
header>span:nth-child(2){flex:1}header small{font-weight:400;color:#4a5568;font-size:13px}
.medida{height:4px;margin:-4px 0 18px;border-radius:4px;background:#e6ebf3;overflow:hidden}.medida i{display:block;height:100%;border-radius:4px;background:#004f9f;transform-origin:left;transition:transform .4s}
h1{margin:0 0 6px;font-size:20px;line-height:1.25;font-weight:600;letter-spacing:-.01em;overflow-wrap:anywhere}
p{margin:0 0 14px;color:#4a5568}
button{width:100%;min-height:46px;margin-top:8px;padding:0 18px;border:0;border-radius:99px;background:#f0f4f9;color:#0a1628;font:inherit;font-weight:600;cursor:pointer;transition:background .2s}
button:hover{background:#e3ebf5}button.primario{background:#004f9f;color:#fff}button.primario:hover{background:#003f80}button:disabled{opacity:.6;cursor:default}
button:focus-visible,textarea:focus-visible,summary:focus-visible{outline:3px solid #5b9bff;outline-offset:2px}
header button{flex:none;width:36px;min-height:36px;margin:0;padding:0;display:grid;place-items:center;background:none;color:#4a5568}
ul{margin:0 0 10px;padding:0;list-style:none}
li{display:flex;gap:10px;padding:8px 0;border-bottom:1px solid #eef2f7}li:last-child{border:0}
li::before{content:"";flex:none;width:10px;height:10px;margin-top:7px;border-radius:50%;background:#b54708}li[data-estado=listo]::before{background:#12805c}
li small,.dato small{display:block;color:#4a5568;font-size:13px}
ol{margin:4px 0 14px;padding:0;list-style:none}
ol li{align-items:center;border:0;padding:6px 0;color:#4a5568}ol li::before{content:attr(data-n);width:26px;height:26px;margin:0;display:grid;place-items:center;background:#eaf2fb;color:#004f9f;font-size:13px;font-weight:600}
ol li[data-hecho]::before{content:"✓";background:#e8f6ef;color:#12805c}ol li[data-ahora]{color:#0a1628;font-weight:600}ol li[data-ahora]::before{background:#004f9f;color:#fff}
summary{min-height:44px;display:flex;align-items:center;color:#004f9f;font-weight:600;cursor:pointer;list-style:none}
.aviso{padding:12px 14px;border-radius:14px;background:#fff7e8;color:#0a1628}.aviso[data-bien]{background:#e8f6ef}
.trabaja{display:flex;align-items:center;gap:12px;margin:0;color:#0a1628}.trabaja i{flex:none;width:20px;height:20px;border:3px solid #d5e3f3;border-top-color:#004f9f;border-radius:50%;animation:gira .8s linear infinite}
.dato{display:flex;align-items:center;gap:10px;padding:9px 0;border-bottom:1px solid #eef2f7}
.dato>span{flex:1;min-width:0;overflow-wrap:anywhere}.dato button{width:auto;min-height:38px;margin:0;font-size:13px}
label{display:block;margin:0 0 12px;font-weight:600}select{display:block;width:100%;min-height:44px;margin-top:4px;padding:0 12px;border:1px solid #c5d3e4;border-radius:12px;background:#fff;color:#0a1628;font:inherit;font-weight:400}.dato select{min-height:36px;font-size:13px}
textarea{width:100%;height:76px;margin:0;padding:12px;border:1.5px dashed #9cb4d0;border-radius:14px;background:#f7fafd;color:#0a1628;font:inherit;resize:none}
section[data-chico]{width:auto;padding:8px;border-radius:99px;cursor:pointer}section[data-chico]>*:not(header){display:none}section[data-chico] header{margin:0;padding-right:8px}section[data-chico] header button{display:none}
@media (prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}
</style><section role="dialog" aria-label="Trayecta"></section>`;
const caja = raiz.querySelector("section");
const CERRADO = "trayecta-cerrado";
const cerrar = () => {
  // La extensión no debe reaparecer en la página siguiente.
  if (EXTENSION) sessionStorage.setItem(CERRADO, "1");
  if (acompanado()) window.parent.__trayectaCerrada = true;
  anfitrion.remove();
};
// Encogido no tapa el formulario; tocarlo lo devuelve.
caja.addEventListener("click", () => caja.removeAttribute("data-chico"));
document.documentElement.append(anfitrion);

/** El texto entra siempre como texto, nunca como HTML. */
function h(etiqueta, atributos, ...hijos) {
  const el = document.createElement(etiqueta);
  for (const [k, v] of Object.entries(atributos ?? {})) {
    if (v === false || v == null) continue;
    if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v === true ? "" : v);
  }
  el.append(...hijos.flat().filter((x) => x != null && x !== false));
  return el;
}
const boton = (texto, onclick, primario) => h("button", { type: "button", class: primario && "primario", onclick }, texto);

function pintar(...partes) {
  const total = estado?.elementos.length ?? 0;
  const logo = document.createElement("span");
  logo.style.flex = "none";
  logo.innerHTML = '<svg width="26" height="26" viewBox="0 0 26 26" aria-hidden="true"><rect width="26" height="26" rx="6.5" fill="#004f9f"/><path d="M5.5 6h11.2l3.8 3.8v1.4h-5.2V20h-4.6v-8.8H5.5z" fill="#fff"/></svg>';
  const trazo = (d) => {
    const x = document.createElement("span");
    x.style.display = "grid";
    x.innerHTML = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="${d}"/></svg>`;
    return x;
  };
  const van = Math.min(estado?.i ?? 0, total);
  const medida = total > 1 && h("div", { class: "medida", "aria-hidden": "true" }, h("i", { style: `transform:scaleX(${van / total})` }));
  caja.replaceChildren(
    ...[
      h(
        "header",
        null,
        logo,
        h("span", null, "Trayecta ", total > 0 && h("small", null, `${Math.min(van + 1, total)} de ${total}`)),
        h("button", { type: "button", "aria-label": "Encoger", title: "Encoger", onclick: (e) => (e.stopPropagation(), caja.setAttribute("data-chico", "")) }, trazo("M6 12h12")),
        h("button", { type: "button", "aria-label": "Cerrar", title: "Cerrar", onclick: cerrar }, trazo("M7 7l10 10M17 7L7 17")),
      ),
      medida,
      ...partes.flat(),
    ].filter(Boolean),
  );
}
const ocupado = (texto) => pintar(h("h1", null, elemento()?.titulo ?? "Un momento"), h("p", { role: "status", class: "trabaja" }, h("i"), h("span", null, texto)));
const fallo = (e) => pintar(h("h1", null, elemento()?.titulo ?? "No se pudo"), h("p", { class: "aviso", role: "alert" }, e.message), boton("Intentar de nuevo", seguir, true), saltar());
const elemento = () => estado?.elementos[estado.i];
const saltar = () => boton("Dejar para después", () => avanzar("omitido"));

/** Los tres momentos, para que siempre se sepa en cuál se está. */
const momentos = (ahora) =>
  h("ol", null, ["Inicias sesión", "Trayecta llena", "Tú revisas y guardas"].map((t, i) => h("li", { "data-n": i + 1, "data-hecho": i < ahora, "data-ahora": i === ahora }, t)));

const ir = (direccion) => location.assign(direccion);

// ---------- Hablar con Trayecta ----------

/**
 * Si Trayecta abrió esta pestaña, le pide la lista y los PDF, y le avisa lo que
 * quedó. Solo se escucha a Trayecta. Desde el marco se hace a través de la
 * página de afuera, que es la que conoce a Trayecta.
 */
/** Con la extensión, por ella; con el botón, con la pestaña de Trayecta que abrió esta. */
const conExtension = (accion, id, espera) =>
  new Promise((listo) => {
    const fin = (v) => {
      clearTimeout(reloj);
      window.removeEventListener("message", oir);
      listo(v);
    };
    const oir = (e) => {
      if (e.source === window && e.data?.de === "extension-trayecta" && e.data.accion === accion && (!id || e.data.id === id)) fin(e.data);
    };
    const reloj = setTimeout(fin, espera, null);
    window.addEventListener("message", oir);
    avisarExtension(accion, id);
  });
const avisarExtension = (accion, id) => window.postMessage({ de: "bot-trayecta", accion, id }, location.origin);
const TRAYECTA = "http://localhost:3100";
const alPuente = () => (acompanado() ? (window.parent.__trayectaPuente ?? null) : null);
function preguntar(accion, id, espera) {
  if (EXTENSION) return conExtension(accion, id, espera);
  if (!window.opener || acompanado()) return Promise.resolve(null);
  return new Promise((listo) => {
    const fin = (v) => {
      clearTimeout(reloj);
      window.removeEventListener("message", oir);
      listo(v);
    };
    const oir = (e) => {
      if (e.origin === TRAYECTA && e.data?.de === "trayecta" && e.data.accion === accion && (!id || e.data.id === id)) fin(e.data);
    };
    const reloj = setTimeout(fin, espera, null);
    window.addEventListener("message", oir);
    window.opener.postMessage({ de: "marcador-cvlac", accion, id }, TRAYECTA);
  });
}
const puente = {
  // La extensión pone sus dos partes por separado: si la otra aún no oye, se pregunta de nuevo.
  lista: async () => ((EXTENSION && (await preguntar("lista", null, 700))) || (await preguntar("lista", null, 2500)))?.paquete ?? null,
  archivos: async (id) => (await preguntar("archivos", id, 25000))?.soportes ?? [],
  hecho: (id) => {
    if (EXTENSION) return avisarExtension("hecho", id);
    if (window.opener && !acompanado()) window.opener.postMessage({ de: "marcador-cvlac", accion: "hecho", id }, TRAYECTA);
  },
};
window.__trayectaPuente = puente;
const trayecta = () => alPuente() ?? puente;

const portapapeles = (espera) => Promise.race([navigator.clipboard?.readText?.().catch(() => "") ?? "", new Promise((r) => setTimeout(r, espera, ""))]);

// ---------- Recibir la lista ----------

const claveDe = (p) => p.elementos.map((e) => e.id).sort().join();
/** Al tocar el botón de nuevo, si en Trayecta se eligió otra cosa se cambia a esa. Si es la misma, sigue donde iba. */
async function renovar() {
  if (acompanado() || !estado || !(EXTENSION || window.opener)) return;
  const p = await puente.lista().catch(() => null);
  // Con la extensión, cada «Llevar» es una lista nueva aunque repita registros.
  const otra = EXTENSION ? p?.creadoEn !== estado.creadoEn : claveDe(p ?? { elementos: [] }) !== estado.clave;
  if (p?.elementos?.length && otra && leer(p)) {
    estado.conectado = true;
    guardar();
  }
}
function leer(texto) {
  try {
    const p = typeof texto === "string" ? JSON.parse(texto) : texto;
    if (p.formato !== "trayecta-cvlac" || p.version !== 2 || !Array.isArray(p.elementos) || !p.elementos.length) return false;
    estado = { clave: claveDe(p), creadoEn: p.creadoEn, elementos: p.elementos, i: 0, hechos: [], origen: "http://localhost:3100" };
    guardar();
    return true;
  } catch {
    return false;
  }
}
async function pedirLista(nota) {
  if (!nota) {
    ocupado("Trayendo tu lista de Trayecta…");
    const lista = await trayecta().lista().catch(() => null);
    if (lista && leer(lista)) {
      estado.conectado = true;
      guardar();
      return seguir();
    }
    const texto = await portapapeles(4000);
    if (texto && leer(texto)) return seguir();
  }
  const zona = h("textarea", { "aria-label": "Pega aquí", placeholder: "Toca aquí y presiona Ctrl V" });
  zona.addEventListener("paste", (e) => {
    e.preventDefault();
    if (leer(e.clipboardData.getData("text"))) void seguir();
    else void pedirLista("Eso no es una lista de Trayecta. Toca «Llevar a CvLAC» allá y vuelve a pegar.");
  });
  pintar(h("h1", null, "Pega tu lista"), h("p", nota ? { class: "aviso", role: "alert" } : null, nota ?? "En Trayecta, toca «Llevar a CvLAC». Después pega aquí."), zona, boton("Abrir Trayecta", () => window.open("http://localhost:3100/copiar?modo=asistente")));
  zona.focus();
}

// ---------- Recorrido ----------

/**
 * Antes de empezar, compara toda la lista con lo que ya hay en CvLAC. Lee cada
 * listado una vez. Lo que ya está no se vuelve a llenar.
 */
async function repasar() {
  const lista = estado.elementos;
  const repaso = {};
  if (lista.length > 1) {
    ocupado("Comparando tu lista con tu CvLAC…");
    for (const clase of new Set(lista.map((e) => e.clase).filter((c) => RUTAS[c]))) {
      const suyos = lista.filter((e) => e.clase === clase);
      const hallados = await pedir({ accion: "buscarVarios", titulos: suyos.map((e) => e.enLista), lista: BASE + RUTAS[clase].lista });
      suyos.forEach((e, i) => (repaso[e.id] = hallados[i]));
    }
  }
  // Con integrantes por agregar, el evento se visita aunque ya exista.
  const estan = lista.filter((e) => repaso[e.id]?.some((x) => x.grado === "igual") && !e.integrantes?.length);
  const empezar = () => {
    for (const e of estan) {
      estado.hechos.push(e.id);
      trayecta().hecho(e.id);
    }
    estado = { ...estado, elementos: lista.filter((e) => !estan.includes(e)), repaso, repasada: true };
    guardar();
    void seguir();
  };
  if (lista.length === 1) return empezar();
  const como = (e) => (estan.includes(e) ? "Ya está en tu CvLAC" : repaso[e.id]?.length ? "Hay algo parecido: te pregunto" : e.clase === "guiado" ? "Insertas cada dato" : (e.avisos[0] ?? "Lo lleno yo"));
  const porHacer = lista.length - estan.length;
  pintar(
    h("h1", null, porHacer ? `${porHacer} por llevar` : "Todo ya está en CvLAC"),
    estan.length > 0 && h("p", null, estan.length === 1 ? "Uno ya está: no lo repito y lo marco en Trayecta." : `${estan.length} ya están: no los repito y los marco en Trayecta.`),
    h("ul", null, lista.map((e) => h("li", { "data-estado": estan.includes(e) && "listo" }, h("span", null, e.titulo, h("small", null, como(e)))))),
    boton(porHacer ? "Empezar" : "Terminar", empezar, true),
  );
}

/**
 * Abre la ficha recién guardada y mira si están los datos que se llevaron. Solo
 * los textos, que CvLAC muestra tal cual: las listas y fechas las escribe a su
 * manera. Devuelve lo que no aparece, o `null` si no se pudo leer.
 */
async function loQueFalta(e, x, ruta) {
  try {
    const r = await fetch(new URL(x.ficha, BASE + ruta.lista), { credentials: "same-origin" });
    if (!r.ok) return null;
    const html = new TextDecoder(/charset=([\w-]+)/i.exec(r.headers.get("content-type") ?? "")?.[1] ?? "iso-8859-1").decode(await r.arrayBuffer());
    const llano = (t) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
    const ficha = llano(new DOMParser().parseFromString(html, "text/html").body.textContent);
    const v = e.valores;
    // Una ficha que ni siquiera trae el nombre es otra página.
    if (!ficha.includes(llano(e.enLista))) return null;
    const mirar = { titulo: "Título", volumen: "Volumen", paginaInicial: "Página inicial", paginaFinal: "Página final", doi: "DOI", lugar: "Lugar", url: "Enlace", publico: "Descripción del público", formato: "Conceptualización del formato", genero: "Descripción del género", integracion: "Integración del usuario", wireframe: "Descripción del wireframe", lineamientos: "Lineamientos", referentes: "Referentes", caracteristicas: "Características técnicas", estructura: "Estructura narrativa" };
    return Object.entries(mirar).flatMap(([k, etiqueta]) => (v[k] && !` ${ficha} `.includes(` ${llano(v[k]).slice(0, 120).trim()}`) ? [etiqueta] : []));
  } catch {
    return null;
  }
}

async function entrar() {
  if (solo()) return pintar(h("h1", null, "Inicia sesión en CvLAC"), h("p", null, "Apenas entres, sigo solo."), momentos(0), h("p", { style: "margin:0;font-size:13px" }, "Trayecta no ve ni guarda tu contraseña."));
  // Ya la escribió: recargar la borraría.
  if (document.getElementById("txt_contrasena")?.value) return pintar(h("h1", null, "Termina de iniciar sesión"), h("p", null, "Cuando estés adentro, toca otra vez el botón de tu barra."), momentos(0));
  ocupado("Un momento…");
  if (!estado) {
    const lista = await puente.lista();
    if (lista && leer(lista)) {
      estado.conectado = true;
      guardar();
    } else leer((await portapapeles(1200)) || "");
  }
  ir(`${BASE}Login/pre_s_login.do`);
}

async function seguir() {
  try {
    if (!(await pedir({ accion: "estado" })).sesion) return entrar();
    if (!estado) return void (await pedirLista());
    if (!estado.repasada) return void (await repasar());
    const e = elemento();
    if (!e) return final();
    if (e.clase === "guiado") return guiado(e);
    const ruta = RUTAS[e.clase];
    if (estado.ficha) return location.href === estado.ficha.direccion ? integrantes(e) : ir(estado.ficha.direccion);
    // Ya se llenó antes: ahora se comprueba que quedó.
    if (estado.llenado) return void (await comprobar(e, ruta));
    if (!estado.revisado) {
      // Lo que se llenó desde el repaso pudo cambiar el listado: solo vale para el primero de su clase.
      let encontrados = estado.repaso?.[e.id];
      if (!encontrados) {
        ocupado("Buscando si ya está en tu CvLAC…");
        encontrados = (await pedir({ accion: "buscar", titulo: e.enLista, lista: BASE + ruta.lista })).encontrados;
      }
      estado.antes = encontrados.map((x) => x.cod);
      guardar();
      if (encontrados.length) return repetido(encontrados);
      estado.revisado = true;
      guardar();
    }
    if (!location.pathname.endsWith(ruta.crear)) return abrir(e, ruta);
    let archivos = {};
    if (e.clase === "web") {
      ocupado("Trayendo tus PDF de Trayecta…");
      archivos = await elegirPdf(await trayecta().archivos(e.id).catch(() => []));
    }
    ocupado("Llenando el formulario…");
    const datos = await pedir({ accion: "llenar", elemento: { ...e, soportes: [] }, archivos });
    estado.llenado = true;
    guardar();
    informe(e, datos);
  } catch (e) {
    fallo(e);
  }
}
/**
 * CvLAC pide dos PDF distintos. Si los nombres los distinguen, se usan; si no,
 * la persona dice cuál es cuál. Nunca se adivina.
 */
function elegirPdf(pdf) {
  if (!pdf.length) return Promise.resolve({});
  const es = (patron) => pdf.filter((s) => patron.test(s.nombre.normalize("NFD").replace(/[\u0300-\u036f]/g, "")));
  const wire = es(/wire|boceto|maqueta|mockup/i);
  const cert = es(/certific|alianza|aval|constancia|carta/i);
  if (wire.length === 1 && cert.length === 1 && wire[0] !== cert[0]) return Promise.resolve({ certificacion: cert[0], wireframe: wire[0] });
  return new Promise((listo) => {
    const elegir = (etiqueta) => {
      const s = h("select", { "aria-label": etiqueta }, h("option", { value: "" }, "Ninguno"), pdf.map((x, i) => h("option", { value: i }, x.nombre)));
      return s;
    };
    const a = elegir("Certificación");
    const b = elegir("Wireframe");
    const nota = h("p", { role: "status" }, "Los nombres no lo dicen. Elígelos y los adjunto.");
    pintar(
      h("h1", null, "¿Cuál PDF es cuál?"),
      nota,
      h("label", null, "Certificación", a),
      h("label", null, "Wireframe", b),
      boton("Adjuntarlos", () => {
        if (a.value && a.value === b.value) return void (nota.textContent = "Es el mismo archivo en los dos. Elige uno distinto.");
        listo({ certificacion: pdf[a.value], wireframe: pdf[b.value] });
      }, true),
    );
  });
}
function abrir(e, ruta) {
  pintar(
    h("h1", null, e.titulo),
    h("p", { class: "aviso", "data-bien": true }, "No está repetido en tu CvLAC."),
    ...(e.avisos.length ? [h("ul", null, e.avisos.map((t) => h("li", null, h("span", null, t))))] : []),
    h("p", null, "Abro el formulario y lo lleno. Tú revisas y guardas."),
    boton("Llenar el formulario", () => ir(BASE + ruta.crear), true),
    saltar(),
  );
}
function repetido(encontrados) {
  pintar(
    h("h1", null, encontrados.some((x) => x.grado === "igual") ? "Ya hay uno con ese nombre" : "Hay uno parecido"),
    encontrados.slice(0, 5).map((x) => h("div", { class: "dato" }, h("span", null, x.titulo), boton("Es este", () => (elemento().integrantes?.length ? irAFicha(x, RUTAS.evento, "ya_estaba") : avanzar("ya_estaba"))))),
    boton("Es otro, seguir", () => {
      estado.revisado = true;
      guardar();
      void seguir();
    }, true),
    saltar(),
  );
}
function informe(e, datos) {
  const fila = (d) => h("li", { "data-estado": d.estado }, h("span", null, d.etiqueta, d.nota && h("small", null, d.nota)));
  const faltan = datos.filter((d) => d.estado !== "listo");
  const listos = datos.filter((d) => d.estado === "listo");
  pintar(
    h("h1", null, faltan.length ? "Te toca a ti" : "Todo quedó lleno"),
    faltan.length > 0 && h("ul", null, faltan.map(fila)),
    h("details", null, h("summary", null, `${listos.length} datos llenos`), h("ul", null, listos.map(fila))),
    h("p", { class: "aviso", "data-bien": !faltan.length }, solo() ? "Revisa y presiona Guardar en CvLAC. Yo compruebo que quedó." : "Revisa y presiona Guardar en CvLAC. Después toca otra vez el botón de tu barra para comprobarlo."),
    boton("Llenar otra vez", rehacer),
    saltar(),
  );
}
function rehacer() {
  estado.llenado = false;
  guardar();
  void seguir();
}
async function comprobar(e, ruta) {
  ocupado("Comprobando que quedó en tu CvLAC…");
  const r = await pedir({ accion: "buscar", titulo: e.enLista, lista: BASE + ruta.lista });
  const nuevos = r.encontrados.filter((x) => x.grado === "igual" && !estado.antes.includes(x.cod));
  if (nuevos.length === 1) {
    const continuar = () => (e.integrantes?.length ? irAFicha(nuevos[0], ruta) : avanzar("guardado"));
    const falta = await loQueFalta(e, nuevos[0], ruta);
    if (!falta?.length) return continuar();
    return pintar(
      h("h1", null, "Quedó guardado, pero míralo"),
      h("p", null, "En la ficha de CvLAC no encontré esto:"),
      h("ul", null, falta.map((t) => h("li", null, h("span", null, t)))),
      boton("Abrir la ficha", () => window.open(new URL(nuevos[0].ficha, BASE + ruta.lista), "trayecta-ficha")),
      boton("Está bien, seguir", continuar, true),
    );
  }
  pintar(
    h("h1", null, e.titulo),
    h("p", { class: "aviso", role: "alert" }, nuevos.length ? "Quedó más de una vez. Borra la copia en CvLAC." : "Aún no aparece en tu lista. Si no lo guardaste, sigue en el formulario."),
    boton("Comprobar de nuevo", seguir, true),
    nuevos.length ? boton("Ya lo arreglé, seguir", () => avanzar("guardado")) : boton("Llenarlo otra vez", rehacer),
    saltar(),
  );
}
function guiado(e) {
  const nota = h("p", { role: "status" }, "Toca un campo en CvLAC y luego Insertar.");
  pintar(
    h("h1", null, e.titulo),
    h("p", null, e.ruta),
    boton("Señalarlo en el menú", async () => {
      const r = await pedir({ accion: "menu", ruta: e.ruta });
      nota.textContent = r.ok ? "Está señalado en el menú." : `Búscalo en el menú: ${e.ruta}`;
    }),
    nota,
    e.campos.map((c) => {
      const b = boton("Insertar", async () => {
        const r = await pedir({ accion: "insertar", etiqueta: c.etiqueta, valor: c.valor });
        if (r.ok) b.textContent = "Listo";
        else nota.textContent = r.nota || "No se pudo insertar. Cópialo a mano.";
      });
      return h("div", { class: "dato" }, h("span", null, h("small", null, c.etiqueta), c.valor), b);
    }),
    boton("Ya lo guardé en CvLAC", () => avanzar("guardado"), true),
    saltar(),
  );
}
// ---------- Integrantes del evento ----------

const ROLES = [
  ["tpo_part_ponente", "Ponente"],
  ["tpo_part_ponenteMag", "Ponente magistral"],
  ["tpo_part_organizador", "Organizador"],
  ["tpo_part_asistente", "Asistente"],
  ["tpo_part_compiladorMem", "Compilador"],
  ["tpo_part_TradSimult", "Traductor"],
];
const palabras = (t) => new Set(t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().split(/[^a-zñ]+/).filter((x) => x.length > 2));
/** Todas las palabras del nombre más corto están en el otro, y son al menos dos. */
function mismaPersona(a, b) {
  const [x, y] = [palabras(a), palabras(b)].sort((m, n) => m.size - n.size);
  return x.size > 1 && [...x].every((p) => y.has(p));
}
/** El evento ya existe en CvLAC: ahí se agregan las demás personas. */
function irAFicha(x, ruta, como = "guardado") {
  estado.ficha = { direccion: new URL(x.ficha, BASE + ruta.lista).href, como };
  guardar();
  ir(estado.ficha.direccion);
}
const terminarFicha = () => avanzar(estado.ficha.como);

function integrantes(e) {
  const enlace = [...document.querySelectorAll("a")].find((a) => /registrar integrante/i.test(a.textContent));
  const ya = [...document.querySelectorAll("tr,li,p,td")].filter((n) => !n.querySelector("tr,li,p,td")).map((n) => n.textContent);
  const yo = document.querySelector("#bodyPrincipal h1")?.textContent ?? "";
  const personas = e.integrantes.filter((p) => !mismaPersona(p, yo));
  const faltan = personas.filter((p) => !ya.some((t) => mismaPersona(p, t)));
  if (!faltan.length) return terminarFicha();
  if (!enlace)
    return pintar(h("h1", null, "Agrega a los integrantes"), h("p", null, "CvLAC no muestra «Registrar integrante» en esta página. Hazlo a mano:"), h("ul", null, faltan.map((p) => h("li", null, h("span", null, p)))), boton("Ya están, seguir", terminarFicha, true));
  pintar(
    h("h1", null, faltan.length === 1 ? "Falta un integrante" : `Faltan ${faltan.length} integrantes`),
    h("p", null, "Elige su papel y lo busco en tu lista de coautores. Guardar lo presionas tú."),
    faltan.map((p) => {
      const rol = h("select", { "aria-label": `Papel de ${p}` }, h("option", { value: "" }, "Su papel"), ROLES.map(([v, t]) => h("option", { value: v }, t)));
      const b = boton("Agregar", () => (rol.value ? void agregar(e, p, rol.value, enlace) : rol.focus()));
      return h("div", { class: "dato" }, h("span", null, p, rol), b);
    }),
    boton("Seguir sin ellos", terminarFicha),
  );
}

async function agregar(e, persona, rol, enlace) {
  // CvLAC abre su propia ventana; se toma la referencia para llenarla.
  const abrirDeVerdad = window.open;
  let w = null;
  window.open = (...a) => (w = abrirDeVerdad.apply(window, a));
  try {
    enlace.click();
  } finally {
    window.open = abrirDeVerdad;
  }
  const lista = async (que, tope) => {
    for (let t = 0; t < tope; t += 200) {
      try {
        const v = que();
        if (v) return v;
      } catch {
        // La ventana está cargando.
      }
      await new Promise((r) => setTimeout(r, 200));
    }
    return null;
  };
  const volver = boton("Volver a los integrantes", () => location.reload());
  if (!w) return pintar(h("h1", null, persona), h("p", { class: "aviso", role: "alert" }, "El navegador no dejó abrir la ventana de CvLAC. Permite las ventanas emergentes de esta página."), volver);
  ocupado(`Buscando a ${persona} en tu lista de coautores…`);
  const casilla = await lista(() => w.document.readyState === "complete" && w.document.getElementsByName(rol)[0], 12000);
  if (!casilla) return pintar(h("h1", null, persona), h("p", { class: "aviso", role: "alert" }, "La ventana de CvLAC no cargó como se esperaba. Termínalo allá."), volver);
  if (!casilla.checked) casilla.click();

  const d = w.document;
  const buscar = [...d.querySelectorAll("a")].find((a) => /buscar/i.test(a.textContent));
  const codigo = `${buscar?.getAttribute("href") ?? ""} ${buscar?.getAttribute("onclick") ?? ""}`;
  const direccion = /['"]([^'"]+\.do[^'"]*)['"]/.exec(codigo)?.[1];
  let candidatos = [];
  if (direccion) {
    try {
      const respuesta = await fetch(new URL(direccion, d.baseURI), { credentials: "same-origin" });
      const html = new TextDecoder(/charset=([\w-]+)/i.exec(respuesta.headers.get("content-type") ?? "")?.[1] ?? "iso-8859-1").decode(await respuesta.arrayBuffer());
      candidatos = [...new DOMParser().parseFromString(html, "text/html").querySelectorAll("a[href*='addRh']")].flatMap((a) => {
        const m = /addRh\(\s*'([^']*)'\s*,\s*'([^']*)'/.exec(decodeURIComponent(a.getAttribute("href")));
        return m && mismaPersona(m[2], persona) ? [{ cod: m[1], nombre: m[2] }] : [];
      });
    } catch {
      // Queda el camino de siempre: la persona la busca en la ventana.
    }
  }
  const poner = (c) => {
    const cod = d.getElementById("cod");
    const nombre = d.getElementById("names");
    if (!cod || !nombre) return aMano();
    cod.value = c.cod;
    nombre.value = c.nombre;
    w.focus();
    esperarGuardado();
  };
  const esperarGuardado = () => {
    pintar(h("h1", null, persona), h("p", { class: "aviso", "data-bien": true }, "Quedó lleno en la ventana de CvLAC. Revisa y presiona Guardar allá."), boton("Ya lo guardé", () => location.reload(), true), volver);
    const reloj = setInterval(() => {
      if (w.closed) {
        clearInterval(reloj);
        location.reload();
      }
    }, 700);
  };
  const aMano = () => {
    if (buscar) buscar.style.outline = "3px solid #004f9f";
    pintar(
      h("h1", null, persona),
      h("p", { class: "aviso" }, "No está en tu lista de coautores de CvLAC. En la ventana, toca «Buscar» y agrégalo: su papel ya quedó marcado."),
      boton("Ir a la ventana", () => w.focus(), true),
      volver,
    );
  };
  if (candidatos.length === 1) return poner(candidatos[0]);
  if (!candidatos.length) return aMano();
  pintar(h("h1", null, `¿Cuál es ${persona}?`), candidatos.slice(0, 6).map((c) => h("div", { class: "dato" }, h("span", null, c.nombre, h("small", null, `Código ${c.cod}`)), boton("Es este", () => poner(c)))), boton("Ninguno", aMano));
}

function avanzar(como) {
  const e = elemento();
  if (como !== "omitido") {
    estado.hechos.push(e.id);
    trayecta().hecho(e.id);
  }
  // Tras guardar uno, el repaso de los de su clase quedó viejo.
  const repaso = Object.fromEntries(Object.entries(estado.repaso ?? {}).filter(([id]) => estado.elementos.find((x) => x.id === id)?.clase !== e.clase));
  estado = { ...estado, repaso, ficha: null, i: estado.i + 1, antes: [], revisado: false, llenado: false };
  guardar();
  void seguir();
}
function terminar() {
  estado = null;
  guardar();
  anfitrion.remove();
}
function final() {
  if (EXTENSION) avisarExtension("fin");
  const n = estado.hechos.length;
  pintar(
    h("h1", null, n === 1 ? "1 registro quedó en CvLAC" : `${n} registros quedaron en CvLAC`),
    n > 0 && h("p", null, estado.conectado ? "Trayecta ya lo sabe. Vuelve a su pestaña y confirma." : "Vuelve a Trayecta para dejarlos marcados."),
    EXTENSION && boton("Volver a Trayecta", () => {
      terminar();
      avisarExtension("volver");
    }, true),
    n > 0 && !EXTENSION && !estado.conectado && boton("Volver a Trayecta", () => {
      window.open(`${estado.origen}/copiar?modo=asistente&hechos=${estado.hechos.join(",")}`);
      estado = null;
      guardar();
      anfitrion.remove();
    }, true),
    !EXTENSION && boton("Traer otra lista", () => {
      estado = null;
      guardar();
      void pedirLista();
    }),
  );
}
/** Las ventanas que abre CvLAC (ciudad, revista, integrante) no llevan panel: solo la ayuda de `cvlac.js`. */
const enVentana = () => {
  try {
    return Boolean(window.opener && window.opener.location.hostname === location.hostname);
  } catch {
    return false;
  }
};
/** Arranque de la extensión: aparece solo si hay algo por llevar y nadie la cerró. */
async function arrancar(pedido, siempre) {
  if (enVentana()) return;
  const p = await puente.lista();
  const nueva = Boolean(p?.elementos?.length) && p.creadoEn !== estado?.creadoEn;
  if (nueva && leer(p)) {
    estado.conectado = true;
    guardar();
  }
  if (nueva || pedido) sessionStorage.removeItem(CERRADO);
  if (sessionStorage.getItem(CERRADO) || (!estado && !siempre)) return;
  document.documentElement.append(anfitrion);
  if (estado) return seguir();
  pintar(h("h1", null, "Elige qué llevar"), h("p", null, "En Trayecta escoges los registros y vuelves aquí con la lista."), boton("Ir a Trayecta", () => avisarExtension("volver"), true));
}
if (EXTENSION) {
  anfitrion.remove();
  window.addEventListener("message", (e) => {
    if (e.source === window && e.data?.de === "extension-trayecta" && e.data.accion === "empezar") void arrancar(true, e.data.siempre);
  });
  window.__trayectaAbrir = () => arrancar(true, true);
  return void arrancar(false, false);
}

window.__trayectaAbrir = async () => {
  await renovar();
  if (window.__trayectaMarco) {
    window.__trayectaCerrada = false;
    const w = window.__trayectaMarco.contentWindow;
    return w.__trayectaAbrir ? w.__trayectaAbrir() : acompanar(window.__trayectaMarco, w.location.href);
  }
  // Dentro del marco, la lista pudo cambiar desde afuera.
  recuperar();
  document.documentElement.append(anfitrion);
  return seguir();
};
void renovar().then(seguir);

})();
