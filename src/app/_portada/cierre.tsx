"use client";

import { useRef, type CSSProperties } from "react";

import { Icono } from "@/components/iconos";

import { useGuion } from "./guion";

export interface Primero {
  clave: string;
  nombre: string;
  /** Lo que CvLAC pide para ese tipo, leído del catálogo. */
  pide: string[];
}

const LADERA = "M0 214 C 150 214, 190 150, 330 150 S 560 178, 700 128 S 930 96, 1050 118 S 1200 60, 1280 66";

/**
 * El cierre: la persona dice qué fue lo último que hizo y ve al instante qué va
 * a necesitar. La lista sale del catálogo, no de un texto aparte.
 */
export function Cierre({ primeros }: { primeros: Primero[] }) {
  const caja = useRef<HTMLElement>(null);
  const { paso, tomar, suyo } = useGuion(caja, primeros.length, 3600);
  const p = primeros[paso]!;
  return (
    <section id="empezar" className="wrap c-seccion" ref={caja}>
      <div className="c-caja">
        <h2>Empecemos.</h2>
        <p className="c-pregunta">¿Qué fue lo último que hiciste?</p>
        <div className="c-tipos" role="group" aria-label="Tipo de producto">
          {primeros.map((x, i) => (
            <button key={x.clave} type="button" aria-pressed={i === paso} onClick={() => tomar(i)}>
              <Icono nombre={x.clave} />
              {x.nombre}
            </button>
          ))}
        </div>
        <div className="c-paisaje">
          <svg viewBox="0 0 1280 330" preserveAspectRatio="none" aria-hidden="true">
            <path d="M0 150 C 190 60, 330 190, 520 110 S 900 10, 1280 96 V330 H0z" fill="#9cc3f0" />
            <path d="M0 236 C 210 120, 380 226, 610 158 S 1010 60, 1280 150 V330 H0z" fill="#3d7bd9" />
            <path d={`${LADERA} V330 H0z`} fill="#004f9f" transform="translate(0 56)" />
            <path d={LADERA} transform="translate(0 56)" fill="none" stroke="#fff" strokeWidth="3" vectorEffect="non-scaling-stroke" strokeDasharray="1 9" strokeLinecap="round" />
          </svg>
          <div className="c-ficha" key={p.clave} aria-live={suyo ? "polite" : "off"}>
            <h3>Ten esto a mano</h3>
            <ul>
              {p.pide.map((x, i) => (
                <li key={x} style={{ "--i": i } as CSSProperties}>
                  <Icono nombre="listo" tamano={18} />
                  {x}
                </li>
              ))}
            </ul>
            <a className="p-boton" href="/crear-cuenta">
              Crear mi cuenta
            </a>
          </div>
          <a className="c-ejemplo" href="/acceso">
            Ya tengo cuenta
          </a>
        </div>
      </div>
    </section>
  );
}
