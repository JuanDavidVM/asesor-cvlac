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
