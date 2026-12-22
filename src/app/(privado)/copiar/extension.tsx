"use client";

import Link from "next/link";
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";

import { Icono } from "@/components/iconos";
import { Lamina } from "@/components/lamina";
import { Marca } from "@/components/ui";

/** Lo que Trayecta le dice a la extensión, si está puesta. */
export const hablar = (mensaje: Record<string, unknown>) => window.postMessage({ de: "trayecta", ...mensaje }, window.location.origin);

interface Estado {
  puesta: boolean;
  /** Página de la extensión en la tienda de Chrome, si ya está publicada. */
  tienda: string | null;
  /** El bot ya se comprobó en el CvLAC real. */
  probado: boolean;
  /** Abre la tienda o, en desarrollo, explica cómo cargarla. `null` si aquí no se puede agregar. */
  agregar: (() => void) | null;
}
const Contexto = createContext<Estado>({ puesta: false, tienda: null, probado: false, agregar: null });

/** Si la extensión está puesta y cómo se consigue. Se entera sola al agregarla, sin recargar. */
export const useExtension = () => useContext(Contexto);

const GUARDADO = "trayecta-extension-aviso";
const DIAS_DE_PAUSA = 14;
/** La extensión responde enseguida: si en este tiempo no lo hizo, no está. */
const ESPERA = 1600;

/** Chrome, Edge y otros basados en Chromium, en computador: donde la extensión funciona. */
function sirveAqui(): boolean {
  const n = navigator as Navigator & { userAgentData?: { mobile: boolean; brands: { brand: string }[] } };
  return Boolean(n.userAgentData && !n.userAgentData.mobile && n.userAgentData.brands.some((b) => b.brand === "Chromium"));
}
function enPausa(): boolean {
  try {
    return Number(localStorage.getItem(GUARDADO)) > Date.now();
  } catch {
    return false;
  }
}
function pausar(dias: number): void {
  try {
    localStorage.setItem(GUARDADO, String(Date.now() + dias * 86_400_000));
  } catch {
    // Volverá a salir en la próxima visita.
  }
}

export function ProveedorExtension({ tienda, probado, carpeta, children }: { tienda: string | null; probado: boolean; /** Solo en desarrollo: la carpeta de la extensión. */ carpeta: string | null; children: ReactNode }) {
  const [puesta, setPuesta] = useState(false);
  const [sirve, setSirve] = useState(false);
  const [aviso, setAviso] = useState<"agregar" | "lista" | null>(null);
  const [pasos, setPasos] = useState(false);
  const ofrecida = useRef(false);

  useEffect(() => {
    const puede = Boolean(tienda || carpeta) && sirveAqui();
    setSirve(puede);
    let reloj = 0;
    const oir = (e: MessageEvent) => {
      if (e.source !== window || e.origin !== window.location.origin || e.data?.de !== "extension-trayecta" || e.data.accion !== "presente") return;
      window.clearTimeout(reloj);
      setPuesta(true);
      setPasos(false);
      // Solo se celebra si se agregó con esta página abierta.
      setAviso(ofrecida.current ? "lista" : null);
    };
    window.addEventListener("message", oir);
    hablar({ accion: "hola" });
    reloj = window.setTimeout(() => {
      ofrecida.current = true;
      if (puede && !enPausa()) setAviso("agregar");
    }, ESPERA);
    return () => {
      window.removeEventListener("message", oir);
      window.clearTimeout(reloj);
    };
  }, [tienda, carpeta]);

  const agregar = sirve && !puesta ? () => (tienda ? void window.open(tienda, "_blank", "noopener,noreferrer") : setPasos(true)) : null;
  const cerrar = (dias: number) => {
    pausar(dias);
    setAviso(null);
  };

  return (
    <Contexto.Provider value={{ puesta, tienda, probado, agregar }}>
      {children}
      {aviso === "agregar" && agregar ? (
        <aside className="aviso-extension" aria-label="Agregar la extensión">
          <Marca tamano={40} />
          <div>
            <b>Llena CvLAC con un clic</b>
            <p>Agrega la extensión y el bot aparece solo cuando abras CvLAC.</p>
            <div>
              <button type="button" className="btn btn-primario btn-sm" onClick={agregar}>
                Agregar extensión
              </button>
              <button type="button" className="btn btn-fantasma btn-sm" onClick={() => cerrar(DIAS_DE_PAUSA)}>
                Ahora no
              </button>
            </div>
          </div>
          <button type="button" className="boton-icono" onClick={() => cerrar(DIAS_DE_PAUSA)} aria-label="Cerrar">
            <Icono nombre="cerrar" tamano={18} />
          </button>
        </aside>
      ) : null}
      {aviso === "lista" ? (
        <aside className="aviso-extension" data-lista role="status">
          <span className="aviso-extension-listo" aria-hidden="true">
            <Icono nombre="listo" tamano={22} />
          </span>
          <div>
            <b>La extensión quedó lista</b>
            <p>Elige qué llevar y el bot te espera en CvLAC.</p>
            <div>
              <Link href="/copiar?modo=asistente" className="btn btn-primario btn-sm" onClick={() => setAviso(null)}>
                Elegir qué llevar
              </Link>
            </div>
          </div>
          <button type="button" className="boton-icono" onClick={() => setAviso(null)} aria-label="Cerrar">
            <Icono nombre="cerrar" tamano={18} />
          </button>
        </aside>
      ) : null}
      {pasos && carpeta ? <Pasos carpeta={carpeta} cerrar={() => setPasos(false)} /> : null}
    </Contexto.Provider>
  );
}

/** Solo en desarrollo, mientras no esté en la tienda. Ninguna página puede abrir `chrome://`: se copia. */
function Pasos({ carpeta, cerrar }: { carpeta: string; cerrar: () => void }) {
  return (
    <Lamina titulo="Probar la extensión en este equipo" cerrar={cerrar}>
      <div className="pila">
        <p>Aún no está en la tienda de Chrome. Cuando esté, aquí será un solo clic.</p>
        <ol className="pasos-extension">
          <li>
            <b>Abre una pestaña y pega esta dirección</b>
            <Copiable texto="chrome://extensions" />
          </li>
          <li>
            <b>Enciende «Modo de desarrollador»</b>
            <span>Arriba a la derecha. En Edge está a la izquierda.</span>
          </li>
          <li>
            <b>Toca «Cargar descomprimida» y elige esta carpeta</b>
            <Copiable texto={carpeta} />
          </li>
          <li>
            <b>Vuelve aquí</b>
            <span>Trayecta la reconoce sola. No hace falta recargar.</span>
          </li>
        </ol>
      </div>
    </Lamina>
  );
}

function Copiable({ texto }: { texto: string }) {
  const [copiado, setCopiado] = useState(false);
  return (
    <button
      type="button"
      className="copiable"
      onClick={() =>
        void navigator.clipboard.writeText(texto).then(
          () => setCopiado(true),
          () => undefined,
        )
      }
    >
      <span>{texto}</span>
      <Icono nombre={copiado ? "listo" : "copiar"} tamano={17} />
      <span className="sr-only">{copiado ? "Copiado" : "Copiar"}</span>
    </button>
  );
}
