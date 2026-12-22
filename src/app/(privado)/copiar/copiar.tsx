"use client";

import Link from "next/link";
import { Fragment, useState, useTransition } from "react";

import { Icono } from "@/components/iconos";
import { useSincronizado } from "@/components/sincronia";
import { AvisoFlotante, EstadoCorto, Renglon, Selector, textoFaltantes, type Mensaje } from "@/components/tarjeta";
import { fechaCorta, Marca, mesCorto } from "@/components/ui";
import type { EvidenciaVista } from "@/features/evidencias/vista";
import { deshacerReporte, marcarReportado } from "@/features/registros/acciones";
import type { RegistroVista } from "@/features/registros/casos-de-uso";
import { camposVigentes, legible, tipoPorClave } from "@/features/registros/catalogo";

import { Asistente } from "./asistente";
import { BotCompacto } from "./bot-compacto";
import { useFlotante } from "./flotante";

type Modo = "copiar" | "asistente";

export function Copiar({
  registros: iniciales,
  evidencias,
  idInicial,
  conAsistente,
  marcador,
  hechos,
}: {
  registros: RegistroVista[];
  evidencias: EvidenciaVista[];
  idInicial: string | null;
  conAsistente: boolean;
  marcador: string;
  hechos: string[];
}) {
  const [registros, setRegistros] = useSincronizado(iniciales);
  const [modo, setModo] = useState<Modo>(conAsistente ? "asistente" : "copiar");
  const porPasar = registros.filter((r) => r.estado === "preparado" || r.estado === "actualizar");
  const [id, setId] = useState<string | null>(idInicial ?? porPasar[0]?.id ?? null);
  const [copiados, setCopiados] = useState<string[]>([]);
  const [mensaje, setMensaje] = useState<Mensaje | null>(null);
  const [pendiente, iniciar] = useTransition();
  const r = registros.find((x) => x.id === id) ?? null;
  const tp = r ? tipoPorClave(r.tipo) : undefined;
  const cola = porPasar.filter((x) => x.id !== id);
  const enCvlac = registros.filter((x) => x.estado === "reportado").sort((a, b) => (b.reportadoEn ?? "").localeCompare(a.reportadoEn ?? ""));
  const casi = registros.filter((x) => x.estado === "pendiente").sort((a, b) => a.faltantes.length - b.faltantes.length);
  const campos = r && tp ? camposVigentes(tp, r.campos).filter((c) => !c.extra || r.campos[c.clave]) : [];
  const llenos = campos.filter((c) => r?.campos[c.clave]);
  const proximo = llenos.find((c) => !copiados.includes(c.clave));
  const opcionales = r && tp ? camposVigentes(tp, r.campos).filter((c) => c.extra && !r.campos[c.clave]) : [];
  const soportes = r ? evidencias.filter((e) => e.registroId === r.id) : [];
  const flotante = useFlotante("Trayecta, copiar a CvLAC");

  function abrir(nuevo: string) {
    setId(nuevo);
    setCopiados([]);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function copiar(clave: string, valor: string, ventana: Window = window) {
    try {
      // El portapapeles es de la ventana que se tocó: puede ser la flotante.
      await ventana.navigator.clipboard.writeText(valor);
      setCopiados((c) => (c.includes(clave) ? c : [...c, clave]));
    } catch {
      setMensaje({ tipo: "error", texto: "El navegador no dejó copiar. Selecciona el texto y usa Ctrl C." });
    }
  }

  function reportar() {
    if (!r) return;
    iniciar(async () => {
      const res = await marcarReportado({ id: r.id });
      if (!res.ok) return setMensaje({ tipo: "error", texto: res.mensaje });
      setRegistros((l) => l.map((x) => (x.id === r.id ? res.datos.registro : x)));
      const siguiente = cola[0];
      setMensaje({ tipo: "ok", texto: siguiente ? "Reportado. Sigue el próximo." : "Reportado. No queda nada por pasar." });
      if (siguiente) abrir(siguiente.id);
    });
  }

  function deshacer(x: RegistroVista) {
    iniciar(async () => {
      const res = await deshacerReporte({ id: x.id });
      if (!res.ok) return setMensaje({ tipo: "error", texto: res.mensaje });
      setRegistros((l) => l.map((y) => (y.id === x.id ? res.datos.registro : y)));
      setMensaje({ tipo: "ok", texto: "Volvió a tu lista por pasar." });
    });
  }

  const filas = r
    ? campos.map((c) => {
        const crudo = r.campos[c.clave] ?? "";
        const hecho = copiados.includes(c.clave);
        return (
          <button
            key={c.clave}
            type="button"
            className="copiar-campo"
            data-copiado={hecho || undefined}
            data-proximo={proximo?.clave === c.clave || undefined}
            disabled={!crudo}
            onClick={(e) => copiar(c.clave, crudo, e.view as unknown as Window)}
            aria-label={crudo ? `Copiar ${c.etiqueta}: ${crudo}` : `${c.etiqueta}, vacío`}
          >
            <span>{c.etiqueta}</span>
            <span>{crudo ? (c.tipo === "mes" && crudo.length === 7 ? mesCorto(crudo) : legible(c, crudo)) : "Vacío"}</span>
            {crudo ? <Icono nombre={hecho ? "listo" : "copiar"} /> : null}
          </button>
        );
      })
    : null;
  const siguienteDato = proximo ? (
    <button type="button" className="btn btn-primario" onClick={(e) => copiar(proximo.clave, r!.campos[proximo.clave]!, e.view as unknown as Window)}>
      <Icono nombre="copiar" tamano={18} />
      {proximo.etiqueta.length > 22 ? "Copiar este dato" : `Copiar ${proximo.etiqueta.toLowerCase()}`}
    </button>
  ) : null;

  return (
    <>
      <div className="encabezado">
        <h1>Llevar a CvLAC</h1>
        <Selector<Modo>
          etiqueta="Cómo llevarlo"
          valor={modo}
          onCambio={setModo}
          opciones={[
            { valor: "copiar", nombre: "Copiar" },
            { valor: "asistente", nombre: "Con asistente" },
          ]}
        />
      </div>

      {modo === "asistente" ? (
        <Asistente
          evidencias={evidencias}
          marcador={marcador}
          hechos={hechos}
          casi={casi}
          registros={porPasar}
          todos={registros}
          alReportar={(nuevos) => setRegistros((l) => l.map((x) => nuevos.find((n) => n.id === x.id) ?? x))}
          avisar={setMensaje}
        />
      ) : r && tp ? (
        <div className="cvlac">
          <section className="cvlac-hoja" key={r.id} aria-label={r.titulo}>
            <div className="fila entre">
              <span className="ficha-icono">
                <Icono nombre={r.tipo} />
              </span>
              <EstadoCorto estado={r.estado} />
            </div>
            <h2 style={{ marginTop: 16 }}>{r.titulo}</h2>
            <p className="ruta-cvlac">
              {tp.rutaCvlac.split("›").map((t, i) => (
                <Fragment key={t}>
                  {i ? <Icono nombre="seguir" tamano={14} /> : null}
                  {t.trim()}
                </Fragment>
              ))}
              <a href="https://scienti.minciencias.gov.co/cvlac/" target="_blank" rel="noopener noreferrer" className="btn btn-fantasma btn-sm">
                Abrir CvLAC
              </a>
            </p>
            {r.faltantes.length ? (
              <Link className="cvlac-falta" href={`/registros?abrir=${r.id}&campo=${r.faltantes[0]!.clave}`}>
                {textoFaltantes(r.faltantes)}. Completar primero
              </Link>
            ) : null}
            <div className="copiar-avance">
              <div className="previa-medida" role="progressbar" aria-label="Datos copiados" aria-valuenow={copiados.length} aria-valuemax={llenos.length}>
                <i style={{ transform: `scaleX(${llenos.length ? copiados.length / llenos.length : 0})` }} />
              </div>
              <span>
                {copiados.length} de {llenos.length}
              </span>
              <button
                type="button"
                className="btn btn-fantasma btn-sm copiar-flotar"
                title="Abre una ventana pequeña con estos datos, que se queda sobre CvLAC mientras los pegas"
                onClick={async () => {
                  if (!(await flotante.abrir())) setMensaje({ tipo: "error", texto: "El navegador no dejó abrir la ventana. Permite las ventanas emergentes." });
                }}
              >
                <Icono nombre="ventana" tamano={18} />
                Copiar en ventana flotante
              </button>
            </div>
            <div>{filas}</div>
            <div className="paso-pie">
              <Link href={`/registros?abrir=${r.id}`} className="btn btn-fantasma">
                Editar
              </Link>
              {siguienteDato}
              {r.estado === "reportado" ? null : (
                <button type="button" className={`btn ${proximo ? "btn-secundario" : "btn-primario"}`} onClick={reportar} disabled={pendiente || r.faltantes.length > 0}>
                  {pendiente ? "Guardando…" : "Ya está en CvLAC"}
                </button>
              )}
            </div>
          </section>
          <aside aria-label="Siguientes y bot" className="cvlac-lado">
            <h2 className="cola-titulo">{cola.length ? "Siguen" : r.estado === "reportado" ? "No queda nada por pasar" : "Es el último por pasar"}</h2>
            <div className="renglones">
              {cola.map((x) => (
                <Renglon key={x.id} icono={x.tipo} titulo={x.titulo} linea={x.estado === "actualizar" ? "Cambió después de reportarlo" : tipoPorClave(x.tipo)?.nombre} onClick={() => abrir(x.id)} />
              ))}
            </div>
            {!cola.length && casi.length ? <Casi registros={casi} /> : null}
            {r.estado === "preparado" || r.estado === "actualizar" ? (
              <section className="bot-lado" aria-labelledby="bot-lado">
                <h2 id="bot-lado">
                  <Marca tamano={22} />
                  Que lo llene el bot
                </h2>
                <BotCompacto
                  key={r.id}
                  registros={[r]}
                  todos={registros}
                  evidencias={evidencias}
                  marcador={marcador}
                  alReportar={(nuevos) => setRegistros((l) => l.map((x) => nuevos.find((n) => n.id === x.id) ?? x))}
                  alTerminar={(texto) => setMensaje({ tipo: "ok", texto })}
                />
                {porPasar.length > 1 ? (
                  <button type="button" className="btn btn-secundario" onClick={() => setModo("asistente")}>
                    Llevar varios a la vez
                  </button>
                ) : null}
              </section>
            ) : null}
          </aside>
          <div className="cvlac-abajo">
            <section className="cvlac-tarjeta" aria-label="Soportes de este registro">
              <h2>Soportes</h2>
              {soportes.length ? (
                <ul className="adjuntos">
                  {soportes.map((e) => (
                    <li key={e.id}>
                      <a className="adjunto" href={`/api/evidencias/${e.id}`} download={e.nombre}>
                        <Icono nombre={e.tipoMime === "application/pdf" ? "archivo" : "imagen"} />
                        <span className="recorte">{e.nombre}</span>
                        <Icono nombre="bajar" tamano={18} />
                      </a>
                      {e.tipoMime !== "application/pdf" || e.tamano > 2 * 1024 * 1024 ? <p className="cvlac-nota">CvLAC solo recibe PDF de hasta 2 MB.</p> : null}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="sutil">
                  {tp.requiereSoporte ? "Aún no tiene soporte. " : "Este dato no pide soporte. "}
                  {tp.requiereSoporte ? <Link href={`/registros?abrir=${r.id}&campo=_soporte`}>Adjuntarlo</Link> : null}
                </p>
              )}
            </section>
            <section className="cvlac-tarjeta" aria-label="Lo que CvLAC también pregunta">
              <h2>CvLAC también puede pedir</h2>
              {opcionales.length ? (
                <div className="completar-fichas">
                  {opcionales.slice(0, 7).map((c) => (
                    <Link key={c.clave} href={`/registros?abrir=${r.id}&campo=${c.clave}`}>
                      {c.etiqueta}
                    </Link>
                  ))}
                </div>
              ) : (
                <p className="sutil">Coautores, palabras clave y área de conocimiento. Se agregan después de guardar, en el detalle del producto.</p>
              )}
            </section>
          </div>
        </div>
      ) : (
        <NadaPorPasar casi={casi} />
      )}
      {modo === "copiar" && enCvlac.length ? (
        <section className="ya-estan" aria-labelledby="ya-estan">
          <h2 id="ya-estan">Ya están en CvLAC</h2>
          <ul>
            {enCvlac.slice(0, 6).map((x) => (
              <li key={x.id}>
                <Icono nombre={x.tipo} />
                <Link href={`/registros?abrir=${x.id}`}>
                  <b className="recorte">{x.titulo}</b>
                  <small>{x.reportadoEn ? fechaCorta(x.reportadoEn) : ""}</small>
                </Link>
                <button type="button" className="btn btn-fantasma btn-sm" onClick={() => deshacer(x)} disabled={pendiente} aria-label={`Deshacer: ${x.titulo}`}>
                  Deshacer
                </button>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      {r
        ? flotante.pintar(
            <div className="flotando-dentro">
              <p className="sutil">
                {copiados.length} de {llenos.length} datos
              </p>
              <h2>{r.titulo}</h2>
              <div>{filas}</div>
              <div className="flotando-pie">
                {siguienteDato ?? (
                  <button type="button" className="btn btn-primario" onClick={reportar} disabled={pendiente || r.estado === "reportado" || r.faltantes.length > 0}>
                    Ya está en CvLAC
                  </button>
                )}
              </div>
            </div>,
          )
        : null}
      <AvisoFlotante mensaje={mensaje} cerrar={() => setMensaje(null)} />
    </>
  );
}

function Casi({ registros }: { registros: RegistroVista[] }) {
  return (
    <>
      <h2 className="cola-titulo cola-casi">A un paso</h2>
      <div className="renglones">
        {registros.slice(0, 4).map((x) => (
          <Renglon key={x.id} icono={x.tipo} titulo={x.titulo} linea={textoFaltantes(x.faltantes)} tono="falta" href={`/registros?abrir=${x.id}&campo=${x.faltantes[0]?.clave ?? ""}`} />
        ))}
      </div>
    </>
  );
}

/** Sin nada listo, lo útil es mostrar qué registro está más cerca. */
export function NadaPorPasar({ casi }: { casi: RegistroVista[] }) {
  return (
    <div className="nada-por-pasar">
      <span className="ficha-icono">
        <Icono nombre={casi.length ? "cvlac" : "listo"} tamano={32} />
      </span>
      <h2>{casi.length ? "Nada listo por ahora" : "Todo está en CvLAC"}</h2>
      <p>{casi.length ? "Completa uno de estos y aparece aquí." : "Cuando agregues algo nuevo, lo pasas desde aquí."}</p>
      {casi.length ? (
        <Casi registros={casi} />
      ) : (
        <Link href="/registros/nuevo" className="btn btn-primario">
          Agregar
        </Link>
      )}
    </div>
  );
}
