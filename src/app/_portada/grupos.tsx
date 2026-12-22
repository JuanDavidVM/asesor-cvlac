"use client";

import { useEffect, useRef, useState } from "react";

import { Icono } from "@/components/iconos";
import { useInvestigacion } from "@/components/investigacion";
import { nombreCategoria, type FichaDeGrupo } from "@/features/grupos/grupos";

import { useALaVista, useSinMovimiento } from "./a-la-vista";
import { FichaGrupo } from "./ficha-grupo";
import { TodosLosSemilleros } from "./semilleros";

/** Se presentan solos saltando de a tres, para que se vea el recorrido. */
const SALTO = 3;
const PRODUCTOS = [
  { icono: "art", titulo: "Alertas tempranas en primer semestre" },
  { icono: "pon", titulo: "Semilleros que enseñan" },
  { icono: "soft", titulo: "Aplicación accesible" },
];

/** Tus productos salen de tu CvLAC y llegan a tu grupo. Elegir otro grupo los manda para allá. */
export function Grupos() {
  const { grupos: FICHAS, semilleros, semillerosDe } = useInvestigacion();
  const caja = useRef<HTMLDivElement>(null);
  const visible = useALaVista(caja, "-20% 0px");
  const quieto = useSinMovimiento();
  const [suyo, setSuyo] = useState(false);
  const [sel, setSel] = useState(0);
  const [abierto, setAbierto] = useState<FichaDeGrupo | null>(null);
  const [llegaron, setLlegaron] = useState(0);
  const [verSemilleros, setVerSemilleros] = useState(false);
  const g = FICHAS[sel % Math.max(1, FICHAS.length)];

  // Cada producto vuela desde la hoja hasta el grupo elegido.
  useEffect(() => {
    const escena = caja.current;
    if (!escena || !visible) return;
    if (quieto) return setLlegaron(PRODUCTOS.length);
    setLlegaron(0);
    const marco = escena.getBoundingClientRect();
    const destino = escena.querySelector(`[data-grupo="${sel}"]`)!.getBoundingClientRect();
    const vuelos = [...escena.querySelectorAll<HTMLElement>(".q-tuyo .q-ficha")].map((ficha, n) => {
      const de = ficha.getBoundingClientRect();
      const x0 = de.left - marco.left;
      const y0 = de.top - marco.top;
      const x1 = destino.right - marco.left - 62 + n * 6;
      const y1 = destino.top - marco.top + 4;
      const v = escena.querySelector<HTMLElement>(`.q-viaja[data-n="${n}"]`)!.animate(
        [
          { transform: `translate(${x0}px, ${y0}px)`, opacity: 1 },
          { transform: `translate(${(x0 + x1) / 2}px, ${Math.min(y0, y1) - 46}px) scale(1.1) rotate(8deg)`, opacity: 1, offset: 0.5 },
          { transform: `translate(${x1}px, ${y1}px) scale(0.56)`, opacity: 1 },
        ],
        { duration: 820, delay: 180 + n * 170, easing: "cubic-bezier(0.5, 0, 0.2, 1)" },
      );
      v.onfinish = () => setLlegaron((k) => Math.max(k, n + 1));
      return v;
    });
    return () => vuelos.forEach((v) => v.cancel());
  }, [sel, visible, quieto]);

  useEffect(() => {
    if (!visible || quieto || suyo) return;
    const t = window.setTimeout(() => {
      // Con un salto que no divide al total, pasan todos.
      setSel((n) => (n + (FICHAS.length % SALTO ? SALTO : 1)) % FICHAS.length);
    }, 3600);
    return () => window.clearTimeout(t);
  }, [visible, quieto, suyo, sel, FICHAS.length]);

  if (!g) return null;
  return (
    <section id="grupos" className="q-seccion">
      <div className="wrap">
        <h2>
          Tu trayectoria también <span className="sf">suma a tu grupo.</span>
        </h2>
        <p className="q-entrada">Lo que dejas al día en CvLAC es lo que tu grupo puede vincular en GrupLAC. Toca uno para conocerlo.</p>
        <div className="q-escena" ref={caja}>
          <div className="q-tuyo">
            <h3>Tu CvLAC</h3>
            <ul>
              {PRODUCTOS.map((p) => (
                <li key={p.icono}>
                  <span className="q-ficha">
                    <Icono nombre={p.icono} />
                  </span>
                  {p.titulo}
                </li>
              ))}
            </ul>
            <p>Una vez aquí, quien lidera el grupo lo vincula.</p>
          </div>
          <div className="q-grupos">
            {FICHAS.map((x, i) => (
              <button
                key={x.clave}
                type="button"
                className="q-grupo"
                data-grupo={i}
                data-cat={x.categoria ?? "?"}
                aria-pressed={i === sel}
                aria-haspopup="dialog"
                aria-label={`${x.nombre}, ${nombreCategoria(x.categoria)}. Ver el grupo`}
                // Señalarlo le manda los productos; tocarlo abre su ficha.
                onPointerEnter={(e) => {
                  if (e.pointerType !== "mouse") return;
                  setSuyo(true);
                  setSel(i);
                }}
                onClick={() => {
                  setSuyo(true);
                  setSel(i);
                  setAbierto(x);
                }}
              >
                <span className="q-letra">{x.categoria ?? "Nuevo"}</span>
                <b>{x.nombre}</b>
                {i === sel && llegaron ? (
                  <span className="q-suma">
                    {PRODUCTOS.slice(0, llegaron).map((p) => (
                      <i key={p.icono}>
                        <Icono nombre={p.icono} tamano={13} />
                      </i>
                    ))}
                  </span>
                ) : null}
              </button>
            ))}
            <div className="q-dato" aria-live={suyo ? "polite" : "off"}>
              <p>
                <b>{g.nombre}</b>
                {g.completo ?? g.disciplina}
                {semillerosDe(g.clave).length ? <span className="q-semilleros">{semillerosDe(g.clave).length === 1 ? "1 semillero" : `${semillerosDe(g.clave).length} semilleros`}</span> : null}
              </p>
              <button type="button" onClick={() => (setSuyo(true), setAbierto(g))}>
                Ver el grupo
              </button>
            </div>
          </div>
          {PRODUCTOS.map((p, n) => (
            <span key={p.icono} className="q-viaja q-ficha" data-n={n} aria-hidden="true">
              <Icono nombre={p.icono} />
            </span>
          ))}
        </div>
        {semilleros.length ? (
          <div className="q-pie">
            <p>
              <b>{semilleros.length} semilleros</b> donde estudiantes y docentes empiezan a investigar.
            </p>
            <button type="button" onClick={() => setVerSemilleros(true)}>
              Ver los semilleros
            </button>
          </div>
        ) : null}
      </div>
      {verSemilleros ? <TodosLosSemilleros cerrar={() => setVerSemilleros(false)} /> : null}
      {abierto ? (
        <FichaGrupo
          grupo={abierto}
          quieto={quieto}
          desde={() => caja.current?.querySelector(`[data-grupo="${FICHAS.indexOf(abierto)}"]`)?.getBoundingClientRect()}
          cambiar={(x) => {
            setAbierto(x);
            setSel(FICHAS.indexOf(x));
          }}
          cerrar={() => setAbierto(null)}
        />
      ) : null}
    </section>
  );
}
