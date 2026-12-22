/**
 * La pestaña de CvLAC que abrió Trayecta. Hay una sola, y la comparten todas las
 * pantallas: por ella se reconoce a quién se le entrega la lista.
 */
export const CVLAC = "https://scienti.minciencias.gov.co";
const ENTRADA = `${CVLAC}/cvlac/Login/pre_s_login.do`;

let pestana: Window | null = null;

export const pestanaCvlac = () => (pestana && !pestana.closed ? pestana : null);

/** Va a la que ya está abierta, para no sacar a la persona de su sesión, o abre una. */
export function abrirCvlac(): Window | null {
  const abierta = pestanaCvlac();
  if (abierta) {
    abierta.focus();
    return abierta;
  }
  // Conserva el vínculo a propósito: sin él las dos pestañas no pueden hablarse.
  pestana = window.open(ENTRADA, "cvlac-de-trayecta");
  return pestana;
}
