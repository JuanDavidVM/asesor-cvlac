"use client";

import { useCallback, useEffect, useState, type RefObject } from "react";

import { useALaVista, useSinMovimiento } from "./a-la-vista";

/**
 * Un guion que avanza solo mientras se ve, hasta que la persona toma el mando.
 * Con «reducir movimiento» no avanza: queda en `quietoEn`.
 */
export function useGuion(ref: RefObject<HTMLElement | null>, total: number, ms: number, { repetir = true, quietoEn = 0 } = {}) {
  const visible = useALaVista(ref, "-20% 0px");
  const quieto = useSinMovimiento();
  const [paso, setPaso] = useState(0);
  const [suyo, setSuyo] = useState(false);
  const andando = visible && !quieto && !suyo;

  useEffect(() => {
    if (quieto) setPaso(quietoEn);
  }, [quieto, quietoEn]);
  useEffect(() => {
    if (!andando) return;
    const t = window.setInterval(() => setPaso((p) => (p + 1 < total ? p + 1 : repetir ? 0 : p)), ms);
    return () => window.clearInterval(t);
  }, [andando, total, ms, repetir]);

  /** La persona elige un paso: desde ahí nada se mueve sin ella. */
  const tomar = useCallback((p: number) => {
    setSuyo(true);
    setPaso(p);
  }, []);
  return { paso, tomar, andando, suyo, quieto };
}
