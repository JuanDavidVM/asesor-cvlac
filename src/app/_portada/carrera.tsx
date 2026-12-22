"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";

import { Icono } from "@/components/iconos";

import { useALaVista, useSinMovimiento } from "./a-la-vista";

const DESDE = 2014;
/** Cuántos productos hubo cada año, de 2014 a 2026. Suman 40, como el perfil de ejemplo. */
const POR_ANIO = [1, 1, 1, 2, 2, 3, 2, 3, 4, 4, 5, 6, 6];
const HASTA = DESDE + POR_ANIO.length - 1;
const TIPOS = [
  ["fa", "Formación"],
  ["art", "Artículo"],
  ["pon", "Ponencia"],
  ["proy", "Proyecto"],
  ["soft", "Software"],
  ["art", "Artículo"],
  ["tes", "Tesis dirigida"],
  ["taller", "Taller"],
  ["cap", "Capítulo de libro"],
] as const;
const ESTADO = { hecho: "en CvLAC", listo: "listo para reportar", falta: "con datos por completar" } as const;
type Clase = keyof typeof ESTADO;
const PRODUCTOS = POR_ANIO.flatMap((n, a) => Array.from({ length: n }, () => DESDE + a)).map((anio, i) => {
  const [icono, tipo] = TIPOS[(i * 4) % TIPOS.length]!;
  const clase: Clase = i < 14 ? "hecho" : i < 23 ? "listo" : "falta";
  return { id: i, anio, icono, tipo, clase };
});

/** Una carrera en una línea: cada producto es una pieza sobre su año. La regla deja recorrerla. */
export function Carrera() {
  const caja = useRef<HTMLElement>(null);
  const visible = useALaVista(caja, "-30% 0px");
  const quieto = useSinMovimiento();
  const [anio, setAnio] = useState(HASTA);
  const [pieza, setPieza] = useState<number | null>(null);
  const contada = useRef(false);
  const detener = useRef<() => void>(() => {});

  // Se cuenta una vez, al llegar. Después la regla es de la persona.
  useEffect(() => {
    if (!visible || quieto || contada.current) return;
    contada.current = true;
    setAnio(DESDE - 1);
    const t = window.setInterval(() => setAnio((a) => (a >= HASTA ? (window.clearInterval(t), a) : a + 1)), 190);
    detener.current = () => window.clearInterval(t);
  }, [visible, quieto]);
  useEffect(() => () => detener.current(), []);

  const vistos = PRODUCTOS.filter((p) => p.anio <= anio);
  const cuantos = (c: Clase) => vistos.filter((p) => p.clase === c).length;
  const deEste = vistos.filter((p) => p.anio === anio).length;
  const tocada = pieza === null ? null : PRODUCTOS[pieza]!;

  return (
    <section className="wrap l-seccion" aria-label="Tu carrera, ordenada" ref={caja}>
      <div className="l-cabeza">
        <h2>
          Tu carrera, <span className="sf">ordenada en una línea.</span>
        </h2>
        <dl>
          {(["hecho", "listo", "falta"] as const).map((c) => (
            <div key={c} data-clase={c}>
              <dd>{cuantos(c)}</dd>
              <dt>{{ hecho: "En CvLAC", listo: "Listos", falta: "Por completar" }[c]}</dt>
            </div>
          ))}
        </dl>
      </div>
      <div className="l-lienzo" style={{ "--n": POR_ANIO.length, "--pos": (Math.max(DESDE, anio) - DESDE + 0.5) / POR_ANIO.length } as CSSProperties}>
        <div className="l-columnas">
          {POR_ANIO.map((_, a) => {
            const y = DESDE + a;
            return (
              <div key={y} data-visto={y <= anio} data-ahora={y === anio}>
                {PRODUCTOS.filter((p) => p.anio === y).map((p, k) => (
                  <button key={p.id} type="button" tabIndex={-1} data-clase={p.clase} style={{ "--k": k } as CSSProperties} aria-label={`${p.tipo} de ${p.anio}, ${ESTADO[p.clase]}`} onClick={() => setPieza(p.id)} onPointerEnter={() => setPieza(p.id)} onPointerLeave={() => setPieza(null)}>
                    <Icono nombre={p.icono} />
                  </button>
                ))}
              </div>
            );
          })}
        </div>
        <div className="l-regla">
          <i />
          <input
            type="range"
            min={DESDE}
            max={HASTA}
            value={Math.max(DESDE, anio)}
            aria-label="Recorrer la carrera por año"
            aria-valuetext={`${anio}: ${vistos.length} productos hasta ese año`}
            onChange={(e) => {
              detener.current();
              setPieza(null);
              setAnio(Number(e.target.value));
            }}
          />
        </div>
        <div className="l-anios" aria-hidden="true">
          {POR_ANIO.map((_, a) => (
            <span key={a} data-ahora={DESDE + a === anio}>
              {DESDE + a}
            </span>
          ))}
        </div>
      </div>
      <p className="l-nota">
        {tocada ? `${tocada.tipo} de ${tocada.anio}, ${ESTADO[tocada.clase]}.` : `${Math.max(DESDE, anio)}: ${deEste} ${deEste === 1 ? "producto" : "productos"}. Mueve la regla para recorrer los años.`} <span>Datos de ejemplo.</span>
      </p>
    </section>
  );
}
