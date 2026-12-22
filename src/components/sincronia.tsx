"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type Dispatch, type SetStateAction } from "react";

/**
 * Estado que parte de lo que mandó el servidor y se pone al día cuando llega
 * algo más nuevo: un cambio hecho en otro apartado o en otra pestaña.
 */
export function useSincronizado<T>(delServidor: T): [T, Dispatch<SetStateAction<T>>] {
  const [valor, setValor] = useState(delServidor);
  const [visto, setVisto] = useState(delServidor);
  if (visto !== delServidor) {
    setVisto(delServidor);
    setValor(delServidor);
  }
  return [visto !== delServidor ? delServidor : valor, setValor];
}

/**
 * Cada guardado vuelve a pintar el layout y cambia `version`. Aquí se avisa a
 * las otras pestañas para que pidan los datos nuevos.
 */
export function Sincronia({ version }: { version: number }) {
  const router = useRouter();
  const canal = useRef<BroadcastChannel | null>(null);
  const primera = useRef(true);
  const ajena = useRef(false);

  useEffect(() => {
    if (!("BroadcastChannel" in window)) return;
    const c = new BroadcastChannel("trayecta-datos");
    canal.current = c;
    c.onmessage = () => {
      // Lo que llega de otra pestaña no se vuelve a anunciar.
      ajena.current = true;
      router.refresh();
    };
    return () => {
      c.close();
      canal.current = null;
    };
  }, [router]);

  useEffect(() => {
    if (primera.current) primera.current = false;
    else if (ajena.current) ajena.current = false;
    else canal.current?.postMessage("cambio");
  }, [version]);

  return null;
}
