/**
 * Lleva de Trayecta a CvLAC y de vuelta, sin abrir pestañas de más. No lee
 * páginas ni conoce la contraseña: solo mueve la lista que la persona eligió.
 */
const TRAYECTA = "http://localhost:3100";
const CVLAC = "https://scienti.minciencias.gov.co/cvlac/";
const ENTRADA = `${CVLAC}Login/pre_s_login.do`;

const mostrar = async (t) => {
  await chrome.tabs.update(t.id, { active: true });
  await chrome.windows.update(t.windowId, { focused: true }).catch(() => undefined);
};
const viva = (id) => (id ? chrome.tabs.get(id).catch(() => null) : null);

/** La pestaña donde trabaja el bot: una sola, aunque haya varias de CvLAC. */
async function irACvlac() {
  const { pestana } = await chrome.storage.session.get("pestana");
  const abiertas = await chrome.tabs.query({ url: `${CVLAC}*` });
  const t = abiertas.find((x) => x.id === pestana) ?? abiertas.sort((a, b) => (b.lastAccessed ?? 0) - (a.lastAccessed ?? 0))[0];
  if (!t) {
    const nueva = await chrome.tabs.create({ url: ENTRADA });
    return chrome.storage.session.set({ pestana: nueva.id });
  }
  await chrome.storage.session.set({ pestana: t.id });
  await mostrar(t);
  await chrome.tabs.sendMessage(t.id, { accion: "empezar" }).catch(() => undefined);
}
async function irATrayecta() {
  const [t] = await chrome.tabs.query({ url: `${TRAYECTA}/*` });
  if (t) return mostrar(t);
  await chrome.tabs.create({ url: `${TRAYECTA}/copiar?modo=asistente` });
}

chrome.runtime.onMessage.addListener((m, quien, responder) => {
  if (quien.id !== chrome.runtime.id) return;
  if (m?.accion === "ir-a-cvlac") void irACvlac();
  else if (m?.accion === "ir-a-trayecta") void irATrayecta();
  else if (m?.accion === "me-toca") {
    // Si la pestaña de trabajo se cerró, la que pregunta la reemplaza.
    void (async () => {
      const { pestana } = await chrome.storage.session.get("pestana");
      const actual = await viva(pestana);
      if (!actual) await chrome.storage.session.set({ pestana: quien.tab.id });
      responder(!actual || pestana === quien.tab.id);
    })();
    return true;
  }
});

/** El icono: en CvLAC muestra el bot; en otra página lleva a elegir qué llevar. */
chrome.action.onClicked.addListener(async (t) => {
  if (!t.url?.startsWith(CVLAC)) return irATrayecta();
  await chrome.storage.session.set({ pestana: t.id });
  await chrome.tabs.sendMessage(t.id, { accion: "empezar", siempre: true }).catch(() => chrome.tabs.reload(t.id));
});

/** Recién agregada, funciona en lo que ya estaba abierto, sin recargar. */
chrome.runtime.onInstalled.addListener(async ({ reason }) => {
  if (reason !== "install") return;
  for (const c of chrome.runtime.getManifest().content_scripts)
    for (const t of await chrome.tabs.query({ url: c.matches }))
      await chrome.scripting.executeScript({ target: { tabId: t.id }, files: c.js, world: c.world ?? "ISOLATED" }).catch(() => undefined);
});
