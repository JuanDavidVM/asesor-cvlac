"use client";

import { useInvestigacion } from "@/components/investigacion";
import { enVentana, VENTANA } from "@/features/grupos/estadistica";
import type { FichaDeGrupo } from "@/features/grupos/grupos";
import { ZONAS } from "@/features/grupos/zonas";

import { Icono } from "./iconos";

import "./grupo.css";

/** Lo que se sabe de un grupo. Lo usan la portada, el perfil y el seguimiento. */
export function DatosDeGrupo({ grupo: g }: { grupo: FichaDeGrupo }) {
  const { semillerosDe } = useInvestigacion();
  const semilleros = semillerosDe(g.clave);
  const hasta = Number(g.leido.slice(0, 4));
  const produccion = ZONAS.map((z) => ({ z, n: enVentana(g, z.clave, hasta) })).filter((x) => x.n);
  return (
    <div className="grupo-datos">
      <p className="grupo-que">{g.que}</p>
      <dl>
        <div>
          <dt>Desde</dt>
          <dd>{g.desde}</dd>
        </div>
        <div>
          <dt>Integrantes</dt>
          <dd>{g.integrantes}</dd>
        </div>
        <div className="grupo-area">
          <dt>Área</dt>
          <dd>{g.disciplina}</dd>
        </div>
      </dl>
      <section>
        <h3>{g.lineas.length === 1 ? "Línea de investigación" : "Líneas de investigación"}</h3>
        <ul>
          {g.lineas.map((l) => (
            <li key={l}>
              <Icono nombre="linea" tamano={18} />
              {l}
            </li>
          ))}
        </ul>
      </section>
      {semilleros.length ? (
        <section>
          <h3>{semilleros.length === 1 ? "Semillero" : `Semilleros (${semilleros.length})`}</h3>
          <ul>
            {semilleros.map((x) => (
              <li key={x.clave} className="grupo-semillero">
                <Icono nombre="var" tamano={18} />
                <span>
                  <b>{x.nombre}</b>
                  <span>{x.linea}</span>
                </span>
                {x.folleto ? (
                  <a href={x.folleto} target="_blank" rel="noopener noreferrer" aria-label={`Folleto de ${x.nombre}`}>
                    Folleto
                  </a>
                ) : null}
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      {produccion.length ? (
        <section>
          <h3>Lo que ha producido en {VENTANA} años</h3>
          <dl className="grupo-produccion">
            {produccion.map(({ z, n }) => (
              <div key={z.clave}>
                <dt>{z.nombre}</dt>
                <dd>{n}</dd>
              </div>
            ))}
          </dl>
        </section>
      ) : null}
      <div className="grupo-enlaces">
        {g.pagina ? (
          <a href={g.pagina} target="_blank" rel="noopener noreferrer">
            Quiénes lo integran
            <Icono nombre="abrir" tamano={15} />
          </a>
        ) : null}
        <a href={g.gruplac} target="_blank" rel="noopener noreferrer">
          Ver en GrupLAC
          <Icono nombre="abrir" tamano={15} />
        </a>
      </div>
      <p className="grupo-fuente">Datos públicos de GrupLAC, leídos el {new Date(`${g.leido}T12:00:00`).toLocaleDateString("es-CO", { day: "numeric", month: "long", year: "numeric" })}.</p>
    </div>
  );
}
