"use client";

import { useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";

interface ConVentana extends Window {
  documentPictureInPicture?: { requestWindow: (o: { width: number; height: number }) => Promise<Window> };
}

/**
 * Lleva un trozo de la app a una ventana pequeña que queda encima de CvLAC.
 * Donde el navegador no lo permite, abre una ventana normal.
 */
export function useFlotante(titulo: string) {
  const [ventana, setVentana] = useState<Window | null>(null);

  useEffect(() => () => ventana?.close(), [ventana]);

  async function abrir(): Promise<boolean> {
    if (ventana && !ventana.closed) {
      ventana.focus();
      return true;
    }
    const pip = (window as ConVentana).documentPictureInPicture;
    let v: Window | null = null;
    try {
      v = pip ? await pip.requestWindow({ width: 380, height: 600 }) : window.open("", "trayecta-flotante", "popup,width=380,height=600");
    } catch {
      v = null;
    }
    if (!v) return false;
    v.document.title = titulo;
    v.document.documentElement.lang = "es";
    v.document.documentElement.className = document.documentElement.className;
    v.document.head.replaceChildren(...[...document.querySelectorAll('style, link[rel="stylesheet"]')].map((n) => n.cloneNode(true)));
    v.document.body.className = `${document.body.className} app flotando`;
    v.document.body.replaceChildren();
    v.addEventListener("pagehide", () => setVentana(null));
    setVentana(v);
    return true;
  }

  const pintar = (hijos: ReactNode) => (ventana ? createPortal(hijos, ventana.document.body) : null);
  return { abrir, pintar, abierta: Boolean(ventana) };
}
