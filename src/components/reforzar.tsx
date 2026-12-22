"use client";

import { useInvestigacion } from "@/components/investigacion";
import { enVentana, VENTANA } from "@/features/grupos/estadistica";
import { nombreCategoria, type FichaDeGrupo } from "@/features/grupos/grupos";
import { FUENTE, PESOS, requisitosDeCategoria, siguienteCategoria } from "@/features/grupos/minciencias";

import { Requisitos } from "./requisitos";

/** La barra llega hasta el doble de la referencia: más allá ya no cambia la lectura. */
const TOPE = 2;
const decimal = (n: number) => n.toLocaleString("es-CO", { maximumFractionDigits: 2 });

/** Qué pide MinCiencias para subir de categoría y, aparte, cómo va frente a los otros grupos. Solo lo ve quien administra. */
export function Reforzar({ grupo: g }: { grupo: FichaDeGrupo }) {
  const { estadistica } = useInvestigacion();
  const hasta = Number(g.leido.slice(0, 4));
  const meta = siguienteCategoria(g.categoria);
  const e = estadistica(g.clave);
  const anios = Array.from({ length: VENTANA }, (_, i) => hasta - VENTANA + 1 + i);
  const ejemplo = e?.zonas[0];
  return (
    <>
      <section className="reforzar" aria-labelledby="exige">
        <h2 id="exige">{g.categoria === meta ? `Para mantenerse en ${meta}` : `Para llegar a categoría ${meta}`}</h2>
        <p className="sutil">Hoy: {nombreCategoria(g.categoria)}. Se comprueba con lo que el grupo tiene en GrupLAC.</p>
        <Requisitos lista={requisitosDeCategoria(meta, g, (zonas) => zonas.reduce((n, z) => n + enVentana(g, z, hasta), 0), hasta)} />
        <details>
          <summary>Qué suma más al puntaje</summary>
          <dl className="pesos">
            {PESOS.map(([nombre, peso]) => (
              <div key={nombre}>
                <dt>{nombre}</dt>
                <dd>{peso}</dd>
              </div>
            ))}
          </dl>
        </details>
        <p className="sutil">
          Requisitos y pesos del{" "}
          <a href={FUENTE.url} target="_blank" rel="noopener noreferrer">
            {FUENTE.nombre}
          </a>
          .
        </p>
      </section>
      <section className="reforzar" aria-labelledby="compara">
        <h2 id="compara">Frente a los otros grupos de Unicamacho</h2>
        {e ? (
          <>
            <p className="sutil">Es una comparación, no un requisito.</p>
            <div className="reforzar-grafico">
              <p className="reforzar-clave">
                <span>
                  <i /> Este grupo, en {VENTANA} años
                </span>
                <span>
                  <i data-marca /> El grupo del medio, con el mismo número de integrantes
                </span>
              </p>
              <ul>
                {e.zonas.map((z) => (
                  <li key={z.zona.clave} title={`${z.zona.nombre}: tiene ${z.tiene}; el grupo del medio tendría ${z.referencia}`}>
                    <span>{z.zona.nombre}</span>
                    <span className="reforzar-barra" aria-hidden="true">
                      <i data-nivel={z.nivel} style={{ width: `${(Math.min(z.indice, TOPE) / TOPE) * 100}%` }} />
                    </span>
                    <span className="reforzar-valor">
                      <b>{z.tiene}</b>, el del medio {z.referencia}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
            <details>
              <summary>De dónde salen estos números</summary>
              <div className="pila">
                <p>
                  Trayecta cuenta los productos que cada grupo publica en GrupLAC de {e.desde} a {e.hasta} y los divide entre sus integrantes activos. Ordena los grupos y toma el del medio, sin contar este.
                </p>
                {ejemplo ? (
                  <p>
                    En {ejemplo.zona.nombre.toLowerCase()}, el del medio tiene {decimal(ejemplo.porIntegrante)} por integrante. Por los {g.integrantes} de {g.nombre}, son {ejemplo.referencia}.
                  </p>
                ) : null}
              </div>
            </details>
          </>
        ) : (
          <p className="sutil">Aún no hay con qué comparar: el grupo es nuevo en GrupLAC.</p>
        )}
        <details>
          <summary>Ver por año</summary>
          <div className="reforzar-tabla">
            <table>
              <thead>
                <tr>
                  <th scope="col">Productos</th>
                  {anios.map((a) => (
                    <th key={a} scope="col">
                      {a}
                    </th>
                  ))}
                  <th scope="col">Total</th>
                </tr>
              </thead>
              <tbody>
                {(e?.zonas ?? []).map((z) => (
                  <tr key={z.zona.clave}>
                    <th scope="row">{z.zona.nombre}</th>
                    {anios.map((a) => (
                      <td key={a}>{g.produccion[z.zona.clave]?.[a] ?? 0}</td>
                    ))}
                    <td>{z.tiene}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      </section>
    </>
  );
}
