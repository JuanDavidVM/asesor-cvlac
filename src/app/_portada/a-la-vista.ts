"use client";

import { useEffect, useState, type RefObject } from "react";

/** Si un elemento está en pantalla. Lo que se mueve solo se detiene cuando no se ve. */
export function useALaVista(ref: RefObject<HTMLElement | null>, margen = "0px"): boolean {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const o = new IntersectionObserver(([e]) => setVisible(Boolean(e?.isIntersecting)), { rootMargin: margen });
    o.observe(el);
    return () => o.disconnect();
  }, [ref, margen]);
  return visible;
}

export function useSinMovimiento(): boolean {
  const [sin, setSin] = useState(false);
  useEffect(() => {
    const m = window.matchMedia("(prefers-reduced-motion: reduce)");
    const leer = () => setSin(m.matches);
    leer();
    m.addEventListener("change", leer);
    return () => m.removeEventListener("change", leer);
  }, []);
  return sin;
}
