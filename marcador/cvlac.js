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
