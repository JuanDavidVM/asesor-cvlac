"use client";

import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";

import { Icono } from "@/components/iconos";
import type { Estado, Faltante } from "@/features/registros/catalogo";

/** «DOI, ISSN y soporte»: enumera en minúscula inicial, salvo las siglas. */
export function enumerar(partes: string[]): string {
  const limpias = partes.map((p) => (/^[A-ZÁÉÍÓÚÑ]{2}/.test(p) ? p : p.charAt(0).toLowerCase() + p.slice(1)));
  if (limpias.length <= 1) return limpias[0] ?? "";
  return `${limpias.slice(0, -1).join(", ")} y ${limpias.at(-1)}`;
}

export function textoFaltantes(faltantes: Faltante[]): string {
  const nombres = faltantes.map((f) => (f.clave === "_soporte" ? "soporte" : f.etiqueta));
  if (nombres.length > 3) return `Faltan ${nombres.length} datos`;
  return `${nombres.length === 1 ? "Falta" : "Faltan"} ${enumerar(nombres)}`;
}

const ESTADO_CORTO: Record<Estado, string> = { pendiente: "Por completar", preparado: "Listo", reportado: "En CvLAC", actualizar: "Actualizar" };

/** Estado en una palabra. El color solo refuerza lo que ya dice el texto. */
export function EstadoCorto({ estado }: { estado: Estado }) {
  return (
    <span className="estado" data-estado={estado}>
      {ESTADO_CORTO[estado]}
    </span>
  );
}

/** Fila de una lista: icono, título, una línea y, si acaso, un estado. */
export function Renglon({
  icono,
  titulo,
  linea,
  tono,
  derecha,
  onClick,
  href,
  id,
}: {
  icono: string;
  titulo: string;
  linea?: ReactNode;
  tono?: "falta" | "vencido" | undefined;
  derecha?: ReactNode;
  onClick?: () => void;
  href?: string;
  id?: string;
}) {
  const dentro = (
    <>
      <span className="ficha-icono">
        <Icono nombre={icono} />
      </span>
      <span className="renglon-texto">
        <span className="renglon-titulo">{titulo}</span>
        {linea ? (
          <span className="renglon-linea" data-tono={tono}>
            {linea}
          </span>
        ) : null}
      </span>
      {derecha}
    </>
  );
  return href ? (
    <Link id={id} href={href} className="renglon">
      {dentro}
    </Link>
  ) : (
    <button id={id} type="button" className="renglon" onClick={onClick}>
      {dentro}
    </button>
  );
}

const useMedida = typeof window === "undefined" ? useEffect : useLayoutEffect;

/** Opciones con un indicador que se desliza hasta la elegida. */
export function Selector<T extends string>({
  etiqueta,
  opciones,
  valor,
  onCambio,
}: {
  etiqueta: string;
  opciones: { valor: T; nombre: string; cuenta?: number }[];
  valor: T;
  onCambio: (v: T) => void;
}) {
  const caja = useRef<HTMLDivElement>(null);
  const [guia, setGuia] = useState<{ x: number; w: number } | null>(null);

  useMedida(() => {
    const medir = () => {
      const el = caja.current?.querySelector<HTMLElement>('[aria-pressed="true"]');
      setGuia(el ? { x: el.offsetLeft, w: el.offsetWidth } : null);
    };
    medir();
    const o = new ResizeObserver(medir);
    if (caja.current) o.observe(caja.current);
    return () => o.disconnect();
  }, [valor, opciones.length]);

  return (
    <div ref={caja} className="selector" role="group" aria-label={etiqueta}>
      {guia ? <i className="selector-guia" style={{ transform: `translateX(${guia.x}px)`, width: guia.w }} aria-hidden="true" /> : null}
      {opciones.map((o) => (
        <button key={o.valor} type="button" aria-pressed={o.valor === valor} onClick={() => onCambio(o.valor)}>
          {o.nombre}
          {o.cuenta !== undefined ? <small>{o.cuenta}</small> : null}
        </button>
      ))}
    </div>
  );
}

export interface Mensaje {
  tipo: "ok" | "error";
  texto: string;
}

/** Aviso flotante. El de éxito se va solo; el de error espera a que lo cierren. */
export function AvisoFlotante({ mensaje, cerrar }: { mensaje: Mensaje | null; cerrar: () => void }) {
  const ref = useRef(cerrar);
  ref.current = cerrar;
  const caja = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!mensaje) return;
    // Por encima de las láminas abiertas, que viven en la capa superior del navegador.
    const el = caja.current;
    if (el?.showPopover) {
      if (el.matches(":popover-open")) el.hidePopover();
      el.showPopover();
    }
    if (mensaje.tipo === "error") return;
    const t = window.setTimeout(() => ref.current(), 4200);
    return () => window.clearTimeout(t);
  }, [mensaje]);
  if (!mensaje) return null;
  return (
    <div ref={caja} popover="manual" className="flotante" data-tipo={mensaje.tipo} role={mensaje.tipo === "error" ? "alert" : "status"}>
      <Icono nombre={mensaje.tipo === "ok" ? "listo" : "ayuda"} tamano={18} />
      <span>{mensaje.texto}</span>
      <button type="button" onClick={cerrar} aria-label="Cerrar aviso">
        <Icono nombre="cerrar" tamano={16} />
      </button>
    </div>
  );
}
