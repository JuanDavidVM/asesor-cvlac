"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { Marca } from "@/components/ui";

import { hablar, useExtension } from "./copiar/extension";
import { abrirCvlac } from "./copiar/pestana-cvlac";

/**
 * El botón «Llenar con Trayecta» de la barra de marcadores, tocado dentro de
 * Trayecta: lleva a CvLAC. Si la pantalla no muestra el bot, además pasa a la que
 * sí, para que se vea qué se está llevando.
 */
export function EscucharBoton() {
  const router = useRouter();
  const ruta = usePathname();
  const [bloqueado, setBloqueado] = useState(false);
  const [listo, setListo] = useState(false);
  const extension = useRef(false);
  extension.current = useExtension().puesta;
  const enCopiar = useRef(false);
  enCopiar.current = ruta === "/copiar";

  useEffect(() => {
    const oir = (e: MessageEvent) => {
      if (e.source !== window || e.origin !== window.location.origin || e.data?.de !== "marcador-trayecta") return;
      const conBot = Boolean(document.querySelector(".bot, .asistente"));
      // Con el bot a la vista y la extensión puesta, él envía la lista y ella lleva.
      if (extension.current) {
        if (!conBot) hablar({ accion: "ir" });
      } else setBloqueado(!abrirCvlac());
      if (!enCopiar.current && !conBot) router.push("/copiar?modo=asistente");
    };
    window.addEventListener("message", oir);
    // Antes de esto nadie oye: sin la marca, el botón lleva por su cuenta a la pantalla del bot.
    setListo(true);
    return () => window.removeEventListener("message", oir);
  }, [router]);

  // El marcador busca esta marca para saber que aquí hay quien le responda.
  return (
    <div data-usa-bot={listo || undefined}>
      {bloqueado ? (
        <div className="boton-bloqueado" role="alertdialog" aria-label="Abrir CvLAC">
          <Marca tamano={24} />
          <p>El navegador no me dejó abrir CvLAC solo.</p>
          <button type="button" className="btn btn-primario btn-sm" autoFocus onClick={() => setBloqueado(!abrirCvlac())}>
            Abrir CvLAC
          </button>
        </div>
      ) : null}
    </div>
  );
}
