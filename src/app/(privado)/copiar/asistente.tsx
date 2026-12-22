"use client";

import { Icono } from "@/components/iconos";
import { Marca } from "@/components/ui";
import type { Mensaje } from "@/components/tarjeta";
import type { EvidenciaVista } from "@/features/evidencias/vista";
import type { RegistroVista } from "@/features/registros/casos-de-uso";

import { AgregarExtension } from "./agregar-extension";
import { BotonMarcador } from "./boton-marcador";
import { NadaPorPasar } from "./copiar";
import { useExtension } from "./extension";
import { CLASE, useBot } from "./usar-bot";

/**
 * El asistente vive en un marcador del navegador: se arrastra una vez y no hay
 * nada que instalar ni descargar. Si la persona tiene la extensión, se usa.
 */
export function Asistente({
  registros,
  todos,
  casi,
  evidencias,
  marcador,
  hechos,
  alReportar,
  avisar,
}: {
  registros: RegistroVista[];
  todos: RegistroVista[];
  casi: RegistroVista[];
  evidencias: EvidenciaVista[];
  marcador: string;
  hechos: string[];
  alReportar: (r: RegistroVista[]) => void;
  avisar: (m: Mensaje) => void;
}) {
  const { agregar, probado } = useExtension();
  const { extension, elegidos, preparado, boton, tengo, ocupado, lista, seleccion, porConfirmar, recordar, llevar, confirmar, elegir, alternar } = useBot({ registros, todos, evidencias, hechos, alReportar, avisar });
  const alConfirmar = () => {
    confirmar();
    window.history.replaceState(null, "", "/copiar?modo=asistente");
  };

  return (
    <div className="asistente">
      {porConfirmar.length ? (
        <section className="asistente-confirmar" aria-label="Por confirmar">
          <div>
            <h2>{porConfirmar.length === 1 ? "1 registro quedó en CvLAC" : `${porConfirmar.length} registros quedaron en CvLAC`}</h2>
            <p>{porConfirmar.map((r) => r.titulo).join("; ")}</p>
          </div>
          <button type="button" className="btn btn-primario" onClick={alConfirmar} disabled={ocupado}>
            {ocupado ? "Guardando…" : "Marcar en CvLAC"}
          </button>
        </section>
      ) : null}

      <ol className="asis-pasos">
        <li data-hecho={boton === "comprobado" || extension || undefined}>
          <Escena cual="arrastrar" />
          <h2>{extension ? "La extensión está lista" : tengo ? "Ya tienes el botón" : agregar ? "Ponlo una sola vez" : "Arrastra el botón a tu barra"}</h2>
          {extension ? (
            <p>Ya no necesitas el botón: el bot aparece solo cuando llevas algo a CvLAC.</p>
          ) : (
            <>
              <p>{tengo ? "Lo usas siempre desde tu barra de marcadores." : agregar ? "Elige cómo:" : "Una sola vez. No se instala ni se descarga nada."}</p>
              {agregar && boton === "no" ? <AgregarExtension agregar={agregar} /> : null}
              <BotonMarcador marcador={marcador} boton={boton} recordar={recordar} />
            </>
          )}
        </li>
        <li data-hecho={preparado || undefined}>
          <Escena cual="preparar" />
          <h2>{preparado ? "CvLAC está abierto" : "Llévalos a CvLAC"}</h2>
          <p>{preparado ? "Deja esta pestaña abierta: de aquí toma tu lista y tus PDF." : "Elige abajo cuáles. Se abre CvLAC en otra pestaña y ahí inicias sesión."}</p>
          <button type="button" className={`btn ${preparado ? "btn-secundario" : "btn-primario"}`} onClick={llevar} disabled={ocupado || !seleccion.length}>
            {preparado ? "Ir a CvLAC" : seleccion.length ? `Llevar ${seleccion.length}` : "Llevar"}
            <Icono nombre="abrir" tamano={16} />
          </button>
        </li>
        <li>
          <Escena cual="llenar" />
          <h2>{extension ? "Inicia sesión y listo" : "Toca el botón allá"}</h2>
          <p>{extension ? "El bot sigue solo." : "Una sola vez."} Llena, adjunta los PDF, agrega integrantes y te dice qué falta. Guardar lo presionas tú.</p>
        </li>
      </ol>

      {lista.length ? (
        <section aria-labelledby="por-llevar">
          <div className="bloque-cabeza">
            <h2 id="por-llevar">Qué vas a llevar</h2>
            <button type="button" className="btn btn-fantasma btn-sm" onClick={() => elegir(seleccion.length === lista.length ? [] : lista.map((e) => e.id))}>
              {seleccion.length === lista.length ? "Quitar todos" : "Elegir todos"}
            </button>
          </div>
          <ul className="asistente-lista">
            {lista.map((e) => (
              <li key={e.id}>
                <label>
                  <input type="checkbox" checked={elegidos.includes(e.id)} onChange={() => alternar(e.id)} />
                  <span className="ficha-icono">
                    <Icono nombre={e.tipo} />
                  </span>
                  <span className="renglon-texto">
                    <span className="renglon-titulo">{e.titulo}</span>
                    <span className="renglon-linea" data-tono={e.avisos.length ? "falta" : undefined}>
                      {e.avisos[0] ?? CLASE[e.clase]}
                    </span>
                  </span>
                </label>
              </li>
            ))}
          </ul>
        </section>
      ) : (
        <NadaPorPasar casi={casi} />
      )}

      <div className="asis-notas">
        {probado ? (
          <p>Revisa cada formulario antes de guardar.</p>
        ) : (
          <p>
            <strong>En prueba.</strong> Aún no se ha usado en el CvLAC real: revisa cada formulario antes de guardar.
          </p>
        )}
        <p>{extension ? "Funciona en computador, con Chrome o Edge." : "Funciona en computador, con Chrome, Edge o Firefox."} En celular, usa Copiar.</p>
      </div>
    </div>
  );
}

/** Los tres gestos, dibujados. No llevan datos. */
function Escena({ cual }: { cual: "arrastrar" | "preparar" | "llenar" }) {
  return (
    <div className={`asis-escena asis-${cual}`} aria-hidden="true">
      <div className="asis-nav">
        <i />
        <i />
        <i />
        {cual === "preparar" ? null : (
          <b>
            <Marca tamano={12} />
          </b>
        )}
      </div>
      {cual === "arrastrar" ? (
        <span className="asis-ficha">
          <Marca tamano={14} />
          Llenar
        </span>
      ) : cual === "preparar" ? (
        <div className="asis-lista">
          {[0, 1, 2].map((i) => (
            <span key={i} style={{ animationDelay: `${i * 0.25}s` }} />
          ))}
        </div>
      ) : (
        <div className="asis-form">
          {[0, 1, 2, 3].map((i) => (
            <span key={i}>
              <u style={{ animationDelay: `${0.4 + i * 0.3}s` }} />
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
