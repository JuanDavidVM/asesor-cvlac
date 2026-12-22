"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";

import { Icono } from "@/components/iconos";
import { pedirSugerencias, preguntar } from "@/features/asistente/acciones";
import type { Contestacion } from "@/features/asistente/operaciones";
import type { Accion } from "@/features/asistente/responder";
import { crearRecordatorio } from "@/features/recordatorios/vista";
import { listarRegistros } from "@/features/registros/acciones";
import type { RegistroVista } from "@/features/registros/casos-de-uso";

import { BotEnCharla } from "./bot-en-charla";

export interface Opcion {
  href: string;
  nombre: string;
  icono: string;
  descarga?: boolean;
}
interface Turno {
  pregunta: string;
  r: Contestacion | null;
  error?: string;
}

const normal = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
const PREGUNTA = /^(que|cual|cuales|como|cuando|donde|cuant|quien|por que|recuerda|avisa|falta|me |tengo |hay |dime|muestra|llena|lleva|carga|sube|pasa|reporta|usa el bot)|\?/;

/** Un solo lugar para buscar y para preguntar. Lo que se escribe decide cuál de las dos va primero. */
export function Preguntar({ opciones: fijas, cerrar }: { opciones: Opcion[]; cerrar: () => void }) {
  const router = useRouter();
  const dialogo = useRef<HTMLDialogElement>(null);
  const entrada = useRef<HTMLInputElement>(null);
  const fin = useRef<HTMLDivElement>(null);
  const [q, setQ] = useState("");
  const [sel, setSel] = useState(0);
  const [todos, setTodos] = useState<RegistroVista[]>([]);
  const registros = useMemo(
    () => todos.map((x) => ({ href: `/registros?abrir=${x.id}`, nombre: x.titulo, icono: x.tipo, busca: normal(`${x.titulo} ${x.codigo} ${x.anio ?? ""}`) })),
    [todos],
  );
  const [ideas, setIdeas] = useState<string[]>([]);
  const [ia, setIa] = useState<string | null>(null);
  const [turnos, setTurnos] = useState<Turno[]>([]);
  const [hechas, setHechas] = useState<string[]>([]);
  const pensando = turnos.at(-1)?.r === null && !turnos.at(-1)?.error;

  useEffect(() => {
    const d = dialogo.current;
    if (d && !d.open) d.showModal();
    let vigente = true;
    void listarRegistros().then((r) => {
      if (vigente && r.ok) setTodos(r.datos.registros);
    });
    void pedirSugerencias().then((r) => {
      if (!vigente || !r.ok) return;
      setIdeas(r.datos.sugerencias);
      setIa(r.datos.ia);
    });
    return () => {
      vigente = false;
      d?.close();
    };
  }, []);
  useEffect(() => {
    fin.current?.scrollIntoView({ block: "end", behavior: "smooth" });
  }, [turnos]);

  const texto = q.trim();
  const n = normal(texto);
  const lista = useMemo<(Opcion & { preguntar?: boolean })[]>(() => {
    if (!n) return [];
    const halladas = [...registros.filter((r) => r.busca.includes(n)).slice(0, 5), ...fijas.filter((o) => normal(o.nombre).includes(n)).slice(0, 4)];
    const pregunta = { href: "", nombre: texto, icono: "chispa", preguntar: true };
    return PREGUNTA.test(n) || !halladas.length ? [pregunta, ...halladas] : [...halladas, pregunta];
  }, [n, texto, registros, fijas]);

  async function hacer(pregunta: string) {
    if (pensando) return;
    setQ("");
    setSel(0);
    const previos = turnos.flatMap((t) => (t.r ? [{ pregunta: t.pregunta, respuesta: t.r.texto }] : [])).slice(-3);
    setTurnos((l) => [...l, { pregunta, r: null }]);
    const poner = (t: Partial<Turno>) => setTurnos((l) => l.map((x, i) => (i === l.length - 1 ? { ...x, ...t } : x)));
    try {
      const r = await preguntar({ pregunta: pregunta.slice(0, 300), turnos: previos });
      if (r.ok) poner({ r: r.datos.contestacion });
      else poner({ error: r.mensaje });
    } catch {
      poner({ error: "No hubo conexión. Intenta de nuevo." });
    }
    entrada.current?.focus();
  }

  function elegir(i: number) {
    const o = lista[i];
    if (!o) return;
    if (o.preguntar) return void hacer(o.nombre);
    cerrar();
    if (o.descarga) window.location.href = o.href;
    else router.push(o.href);
  }

  async function ejecutar(a: Exclude<Accion, { tipo: "ir" }>, clave: string) {
    if (a.tipo === "copiar") {
      await navigator.clipboard.writeText(a.valor).catch(() => {});
      return setHechas((h) => [...h, clave]);
    }
    const r = await crearRecordatorio({ titulo: a.titulo, fecha: a.fecha, registro: a.registro });
    if (r.ok) setHechas((h) => [...h, clave]);
    else setTurnos((l) => [...l, { pregunta: a.titulo, r: null, error: r.mensaje }]);
  }

  return (
    <dialog
      ref={dialogo}
      className="paleta"
      aria-label="Preguntar o buscar"
      onCancel={(e) => {
        e.preventDefault();
        cerrar();
      }}
      onMouseDown={(e) => {
        if (e.target === dialogo.current) cerrar();
      }}
    >
      <div className="paleta-interior">
        <div className="paleta-campo">
          <Icono nombre="chispa" />
          <input
            ref={entrada}
            autoFocus
            role="combobox"
            aria-expanded={lista.length > 0}
            aria-controls="paleta-lista"
            aria-activedescendant={lista.length ? `paleta-${sel}` : undefined}
            aria-label="Pregunta algo o busca un registro"
            placeholder={turnos.length ? "Pregunta otra cosa" : "Pregunta, busca o pide llevar algo a CvLAC"}
            maxLength={300}
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setSel(0);
            }}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") {
                e.preventDefault();
                setSel((s) => Math.min(s + 1, lista.length - 1));
              } else if (e.key === "ArrowUp") {
                e.preventDefault();
                setSel((s) => Math.max(s - 1, 0));
              } else if (e.key === "Enter") {
                e.preventDefault();
                elegir(sel);
              }
            }}
          />
          <button type="button" className="boton-icono" onClick={cerrar} aria-label="Cerrar">
            <Icono nombre="cerrar" />
          </button>
        </div>

        {lista.length ? (
          <ul id="paleta-lista" className="paleta-lista" role="listbox" aria-label="Resultados">
            {lista.map((o, i) => (
              <li key={`${o.href}-${o.nombre}`} id={`paleta-${i}`} role="option" aria-selected={i === sel} onMouseEnter={() => setSel(i)} onClick={() => elegir(i)}>
                <Icono nombre={o.icono} />
                <span className="recorte">{o.preguntar ? `Preguntar: ${o.nombre}` : o.nombre}</span>
              </li>
            ))}
          </ul>
        ) : turnos.length ? (
          <div className="charla" aria-live="polite">
            {turnos.map((t, i) => (
              <section key={i}>
                <p className="charla-pregunta">{t.pregunta}</p>
                {t.r ? (
                  <div className="charla-respuesta">
                    <p>{t.r.texto}</p>
                    {t.r.puntos.length ? (
                      <ul>
                        {t.r.puntos.map((p) => (
                          <li key={p.href + p.titulo}>
                            <Link href={p.href} onClick={cerrar}>
                              <Icono nombre={p.icono} />
                              <span>
                                <b>{p.titulo}</b>
                                <small data-tono={p.tono}>{p.detalle}</small>
                              </span>
                            </Link>
                          </li>
                        ))}
                      </ul>
                    ) : null}
                    {t.r.bot?.length && todos.length ? <BotEnCharla ids={t.r.bot} todos={todos} alReportar={(l) => setTodos((x) => x.map((r) => l.find((n) => n.id === r.id) ?? r))} /> : null}
                    <div className="charla-acciones">
                      {t.r.acciones.map((a, j) => {
                        const clave = `${i}-${j}`;
                        const estilo = `btn btn-sm ${j ? "btn-secundario" : "btn-primario"}`;
                        if (a.tipo !== "ir")
                          return (
                            <button key={clave} type="button" className={estilo} disabled={hechas.includes(clave)} onClick={() => ejecutar(a, clave)}>
                              <Icono nombre={hechas.includes(clave) ? "listo" : a.tipo === "copiar" ? "copiar" : "calendario"} tamano={16} />
                              {hechas.includes(clave) ? (a.tipo === "copiar" ? "Copiado" : "Guardado") : a.nombre}
                            </button>
                          );
                        return a.href.startsWith("/api/") ? (
                          <a key={clave} href={a.href} download className={estilo}>
                            {a.nombre}
                          </a>
                        ) : (
                          <Link key={clave} href={a.href} className={estilo} onClick={cerrar}>
                            {a.nombre}
                          </Link>
                        );
                      })}
                      {t.r.fuente !== "Trayecta" ? <small>Respondió {t.r.fuente}. Puede equivocarse.</small> : null}
                    </div>
                  </div>
                ) : t.error ? (
                  <p className="charla-respuesta" role="alert">
                    {t.error}
                  </p>
                ) : (
                  <p className="charla-pensando" role="status">
                    <span className="sr-only">Pensando</span>
                    <i />
                    <i />
                    <i />
                  </p>
                )}
              </section>
            ))}
            <div ref={fin} />
          </div>
        ) : (
          <div className="paleta-inicio">
            <div className="paleta-ideas">
              {ideas.map((x) => (
                <button key={x} type="button" onClick={() => hacer(x)}>
                  {x}
                </button>
              ))}
            </div>
            <ul className="paleta-atajos" aria-label="Atajos">
              {fijas.slice(4).map((o) => (
                <li key={o.href}>
                  {o.descarga ? (
                    <a href={o.href} download>
                      <Icono nombre={o.icono} tamano={18} />
                      {o.nombre}
                    </a>
                  ) : (
                    <Link href={o.href} onClick={cerrar}>
                      <Icono nombre={o.icono} tamano={18} />
                      {o.nombre}
                    </Link>
                  )}
                </li>
              ))}
            </ul>
            <p className="paleta-pie">
              Responde con tus registros y tus fechas.{ia ? ` Lo que no sepa se lo pregunta a ${ia}, con tus títulos y estados, sin tus archivos ni tu correo.` : " Nada sale de Trayecta."}
            </p>
          </div>
        )}
      </div>
    </dialog>
  );
}
