/**
 * Entre el bot, que corre en la página de CvLAC, y lo que guarda la extensión.
 * La lista y los PDF se piden de a uno y se borran al terminar.
 */
(() => {
  if (globalThis.__trayectaEnlace) return;
  globalThis.__trayectaEnlace = true;
  const responder = (m) => window.postMessage({ de: "extension-trayecta", ...m }, location.origin);
  const leer = async () => (await chrome.storage.local.get("paquete")).paquete ?? null;
  const sinArchivos = (p) => p && { ...p, elementos: p.elementos.map((e) => ({ ...e, soportes: e.soportes.map(({ base64: _, ...s }) => s) })) };

  window.addEventListener("message", async (e) => {
    if (e.source !== window || e.origin !== location.origin || e.data?.de !== "bot-trayecta") return;
    const { accion, id } = e.data;
    if (accion === "lista") responder({ accion, paquete: (await chrome.runtime.sendMessage({ accion: "me-toca" })) ? sinArchivos(await leer()) : null });
    else if (accion === "archivos") responder({ accion, id, soportes: (await leer())?.elementos.find((x) => x.id === id)?.soportes.filter((s) => s.base64) ?? [] });
    else if (accion === "hecho") {
      const { resultado } = await chrome.storage.local.get("resultado");
      const elementos = (resultado?.elementos ?? []).filter((x) => x.id !== id);
      await chrome.storage.local.set({ resultado: { formato: "trayecta-cvlac-resultado", elementos: [...elementos, { id, estado: "guardado" }] } });
    } else if (accion === "fin") await chrome.storage.local.remove("paquete");
    else if (accion === "volver") void chrome.runtime.sendMessage({ accion: "ir-a-trayecta" });
  });
  chrome.runtime.onMessage.addListener((m, quien) => {
    if (quien.id === chrome.runtime.id && m?.accion === "empezar") responder({ accion: "empezar", siempre: Boolean(m.siempre) });
  });
})();
