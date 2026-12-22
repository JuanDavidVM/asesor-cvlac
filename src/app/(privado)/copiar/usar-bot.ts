"use client";

import { useEffect, useRef, useState, useTransition } from "react";

import type { Mensaje } from "@/components/tarjeta";
import { ARRANQUE, VERSION_MARCADOR } from "@/features/cvlac/version-marcador";
import { armarPaquete, elementoDeCarga, leerResultado, MAXIMO_PDF_CVLAC, porCargar, type ElementoCarga, type SoporteCarga } from "@/features/cvlac/paquete";
import type { EvidenciaVista } from "@/features/evidencias/vista";
import { marcarReportado } from "@/features/registros/acciones";
import type { RegistroVista } from "@/features/registros/casos-de-uso";

import { hablar, useExtension } from "./extension";
import { abrirCvlac, CVLAC, pestanaCvlac } from "./pestana-cvlac";

export const CLASE: Record<ElementoCarga["clase"], string> = { evento: "Se llena solo", articulo: "Se llena solo", web: "Se llena solo", guiado: "Insertas cada dato" };
/** Guarda la versión del botón que se tocó en Trayecta, o `dicho` si la persona dice que ya lo tiene. */
const YA_TENGO = "trayecta-marcador";
export type Boton = "no" | "puesto" | "comprobado" | "viejo";


async function aBase64(archivo: Blob): Promise<string> {
  const url = await new Promise<string>((listo, falla) => {
    const l = new FileReader();
    l.onload = () => listo(String(l.result));
    l.onerror = () => falla(l.error);
    l.readAsDataURL(archivo);
  });
  return url.slice(url.indexOf(",") + 1);
}

/**
 * Lo que hace el bot de CvLAC desde Trayecta: arma la lista, se la pasa al
 * marcador o a la extensión y marca lo que la persona confirma. Lo usan la
 * pantalla de CvLAC y el panel de preguntas.
 */
export function useBot({
  registros,
  todos,
  evidencias,
  hechos = [],
  alReportar,
  avisar,
}: {
  /** Los que se pueden llevar. */
  registros: RegistroVista[];
  /** Todos: de aquí sale el evento de cada ponencia. */
  todos: RegistroVista[];
  evidencias: EvidenciaVista[];
  hechos?: string[];
  alReportar: (r: RegistroVista[]) => void;
  avisar: (m: Mensaje) => void;
}) {
  const porLlevar = porCargar(registros);
  const { puesta: extension } = useExtension();
  const prepararRef = useRef(() => {});
  const [elegidos, setElegidos] = useState<string[]>(() => porLlevar.map((r) => r.id));
  const [vistos, setVistos] = useState<string[]>(hechos);
  const [preparado, setPreparado] = useState(false);
  const [boton, setBoton] = useState<Boton>("no");
  const tengo = boton !== "no" && boton !== "viejo";
  const [ocupado, iniciar] = useTransition();
  const avisarRef = useRef(avisar);
  avisarRef.current = avisar;

  useEffect(() => {
    const reconocer = (v: string | null) => setBoton(!v || v === "0" ? "no" : v === ARRANQUE ? "comprobado" : v === "dicho" ? "puesto" : "viejo");
    try {
      reconocer(localStorage.getItem(YA_TENGO));
    } catch {
      // Sin almacenamiento, se muestra el paso completo.
    }
    const oir = (e: MessageEvent) => {
      if (e.source !== window || e.origin !== window.location.origin) return;
      // Tocar el botón en esta misma página lo comprueba.
      if (e.data?.de === "marcador-trayecta") {
        reconocer(String(e.data.version));
        // Con la extensión, tocarlo es lo mismo que «Llevar». Sin ella, `EscucharBoton` abre CvLAC.
        return prepararRef.current();
      }
      if (e.data?.de !== "extension-trayecta") return;
      if (e.data.accion === "recibido") setPreparado(true);
      else if (e.data.accion === "resultado") setVistos((v) => [...new Set([...v, ...(leerResultado(e.data.resultado) ?? [])])]);
      else if (e.data.accion === "recargar") avisarRef.current({ tipo: "error", texto: "La extensión se actualizó. Recarga esta página para usarla." });
      else if (e.data.accion === "error") avisarRef.current({ tipo: "error", texto: "Tu extensión es de otra versión. Actualízala." });
    };
    window.addEventListener("message", oir);
    hablar({ accion: "hola" });
    return () => window.removeEventListener("message", oir);
  }, []);

  function recordar(v: boolean) {
    setBoton(v ? "puesto" : "no");
    try {
      localStorage.setItem(YA_TENGO, v ? "dicho" : "0");
    } catch {
      // Es solo una comodidad.
    }
  }

  const soportesDe = (id: string): (SoporteCarga & { id: string })[] => evidencias.filter((e) => e.registroId === id).map(({ id: ide, nombre, tipoMime, tamano }) => ({ id: ide, nombre, tipoMime, tamano }));
  const lista = porLlevar.flatMap((r) => elementoDeCarga(r, soportesDe(r.id), todos.find((x) => x.id === r.padreId) ?? null) ?? []);
  const seleccion = lista.filter((e) => elegidos.includes(e.id));
  const porConfirmar = porLlevar.filter((r) => vistos.includes(r.id));

  /** Los PDF que CvLAC recibe de un registro, ya leídos. */
  const archivosDe = (id: string) =>
    Promise.all(
      soportesDe(id)
        .filter((s) => s.tipoMime === "application/pdf" && s.tamano <= MAXIMO_PDF_CVLAC)
        .map(async ({ id: ide, ...s }) => {
          const r = await fetch(`/api/evidencias/${ide}`);
          if (!r.ok) throw new Error("soporte");
          return { ...s, base64: await aBase64(await r.blob()) };
        }),
    );

  async function paquete(conArchivos: boolean) {
    const elementos = await Promise.all(
      seleccion.map(async (e) => {
        if (!conArchivos || e.clase !== "web") return { ...e, soportes: e.soportes.map(({ nombre, tipoMime, tamano }) => ({ nombre, tipoMime, tamano })) };
        return { ...e, soportes: await archivosDe(e.id) };
      }),
    );
    return armarPaquete(elementos, new Date().toISOString());
  }

  /**
   * La pestaña de CvLAC que se abrió desde aquí puede pedir la lista y los PDF, y
   * avisar qué quedó guardado. Solo ella, solo desde CvLAC y solo lo elegido.
   */
  const atender = useRef<(e: MessageEvent) => void>(() => {});
  atender.current = (e) => {
    const pestana = pestanaCvlac();
    if (e.origin !== CVLAC || !pestana || e.source !== pestana || e.data?.de !== "marcador-cvlac") return;
    const responder = (m: Record<string, unknown>) => pestana.postMessage({ de: "trayecta", ...m }, CVLAC);
    const id = String(e.data.id ?? "");
    // El botón de la barra es una copia: aquí recibe el código de hoy.
    if (e.data.accion === "codigo")
      void (e.data.version === VERSION_MARCADOR ? Promise.resolve(null) : import("@/features/cvlac/marcador.generado").then((m) => m.MARCADOR.replaceAll("__ORIGEN__", window.location.origin))).then((codigo) => responder({ accion: "codigo", codigo }));
    else if (e.data.accion === "lista") void paquete(false).then((p) => p.elementos.length && responder({ accion: "lista", paquete: p }));
    else if (e.data.accion === "archivos" && seleccion.some((x) => x.id === id))
      archivosDe(id).then(
        (soportes) => responder({ accion: "archivos", id, soportes }),
        () => responder({ accion: "archivos", id, soportes: [] }),
      );
    else if (e.data.accion === "hecho" && porLlevar.some((r) => r.id === id)) setVistos((v) => [...new Set([...v, id])]);
  };
  useEffect(() => {
    const oir = (e: MessageEvent) => atender.current(e);
    window.addEventListener("message", oir);
    return () => window.removeEventListener("message", oir);
  }, []);

  /** Deja la lista lista y abre CvLAC. El portapapeles es el respaldo si las pestañas no logran hablarse. */
  function llevar() {
    // La extensión recibe la lista y ella misma lleva a CvLAC.
    if (extension) return preparar();
    if (!abrirCvlac()) return avisar({ tipo: "error", texto: "El navegador no dejó abrir CvLAC. Permite las ventanas emergentes de Trayecta." });
    preparar();
  }

  function preparar() {
    iniciar(async () => {
      try {
        if (extension) hablar({ accion: "enviar", paquete: await paquete(true) });
        else {
          setPreparado(true);
          const texto = JSON.stringify(await paquete(false));
          await navigator.clipboard.writeText(texto).catch((e) => {
            // Con la pestaña conectada no hace falta el portapapeles.
            if (!pestanaCvlac()) throw e;
          });
        }
      } catch {
        setPreparado(false);
        avisar({ tipo: "error", texto: extension ? "No se pudo leer un soporte. Revisa tu conexión." : "El navegador no dejó copiar la lista. Permite el portapapeles e intenta de nuevo." });
      }
    });
  }

  prepararRef.current = () => (extension ? preparar() : setPreparado(true));

  /** Marca en Trayecta lo que ya quedó en CvLAC, con el evento de cada ponencia. */
  function confirmar(cuales: RegistroVista[] = porConfirmar) {
    iniciar(async () => {
      const listos: RegistroVista[] = [];
      let fallo: string | null = null;
      const conPadres = [...new Set(cuales.flatMap((r) => (r.padreId ? [r.id, r.padreId] : [r.id])))];
      for (const id of conPadres) {
        const res = await marcarReportado({ id });
        if (res.ok) listos.push(res.datos.registro);
        else fallo = res.mensaje;
      }
      alReportar(listos);
      setPreparado(false);
      if (fallo) return avisar({ tipo: "error", texto: fallo });
      setVistos([]);
      hablar({ accion: "confirmado" });
      avisar({ tipo: "ok", texto: cuales.length === 1 ? "1 registro marcado en CvLAC." : `${cuales.length} registros marcados en CvLAC.` });
    });
  }

  const elegir = (ids: string[]) => {
    setPreparado(false);
    setElegidos(ids);
  };
  const alternar = (id: string) => elegir(elegidos.includes(id) ? elegidos.filter((x) => x !== id) : [...elegidos, id]);

  return { extension, elegidos, preparado, boton, tengo, ocupado, lista, seleccion, porConfirmar, porLlevar, recordar, llevar, confirmar, elegir, alternar };
}
