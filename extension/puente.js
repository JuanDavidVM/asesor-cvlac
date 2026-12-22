/**
 * Puente con la página de Trayecta. Recibe el paquete que la persona envía y le
 * entrega el resultado. Solo corre en las direcciones de Trayecta del manifiesto.
 */
(() => {
  if (globalThis.__trayectaPuenteExt) return;
  globalThis.__trayectaPuenteExt = true;
  const FORMATO = "trayecta-cvlac";
  const responder = (mensaje) => window.postMessage({ de: "extension-trayecta", ...mensaje }, location.origin);
  const version = chrome.runtime.getManifest().version;

  async function entregarResultado() {
    const { resultado } = await chrome.storage.local.get("resultado");
    if (resultado) responder({ accion: "resultado", resultado });
  }

  window.addEventListener("message", async (e) => {
    if (e.source !== window || e.origin !== location.origin || e.data?.de !== "trayecta") return;
    // Chrome la actualizó con esta página abierta: la copia vieja ya no puede hablar con ella.
    if (!chrome.runtime?.id) return responder({ accion: "recargar" });
    if (e.data.accion === "hola") {
      responder({ accion: "presente", version });
      await entregarResultado();
    } else if (e.data.accion === "enviar") {
      const p = e.data.paquete;
      if (p?.formato !== FORMATO || p.version !== 2 || !Array.isArray(p.elementos)) return responder({ accion: "error" });
      await chrome.storage.local.set({ paquete: p, resultado: null });
      responder({ accion: "recibido", cuantos: p.elementos.length });
      void chrome.runtime.sendMessage({ accion: "ir-a-cvlac" });
    } else if (e.data.accion === "ir") {
      void chrome.runtime.sendMessage({ accion: "ir-a-cvlac" });
    } else if (e.data.accion === "confirmado") {
      await chrome.storage.local.remove("resultado");
    }
  });
  chrome.storage.onChanged.addListener((c, area) => {
    if (area === "local" && c.resultado?.newValue) void entregarResultado();
  });
  responder({ accion: "presente", version });
})();
