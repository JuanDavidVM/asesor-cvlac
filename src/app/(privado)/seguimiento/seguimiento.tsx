"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { cuandoEs, diaLocal } from "@/components/fechas";
import { Icono } from "@/components/iconos";
import { useInvestigacion } from "@/components/investigacion";
import { Lamina } from "@/components/lamina";
import { AvisoFlotante, Selector, type Mensaje } from "@/components/tarjeta";
import { aportesDe, frase } from "@/features/grupos/estadistica";
import type { Administrador } from "@/features/administradores/tipos";
import { recordarMiembros } from "@/features/seguimiento/acciones";
import { DIAS_ENTRE_AVISOS, MAXIMO_MENSAJE, PLAZOS_AVISO, type Miembro, type Seguimiento as Datos } from "@/features/seguimiento/tipos";

import { Administradores } from "./administradores";
import { Grupos, Semilleros } from "./grupos";

type Vista = "personas" | "grupos" | "semilleros" | "administradores";

/** El nombre de un grupo por su clave; si es de otra institución, el que escribió la persona. */
function useNombreGrupo() {
  const { grupo } = useInvestigacion();
  return (g: string | null) => (g ? (grupo(g)?.nombre ?? g) : "Sin grupo");
}

const personas = (n: number) => (n === 1 ? "1 persona" : `${n} personas`);
/** «Volumen» baja; «ISBN» se queda. */
const minuscula = (t: string) => (/^.[A-ZÁÉÍÓÚÑ]/.test(t) ? t : t[0]!.toLowerCase() + t.slice(1));
const inicialesDe = (n: string) => n.split(/\s+/).slice(0, 2).map((p) => p[0]?.toUpperCase()).join("");

/** Qué le falta a cada persona que comparte su avance, y recordárselo. */
export function Seguimiento({ datos, administradores }: { datos: Datos; administradores: Administrador[] }) {
  const router = useRouter();
  const nombreGrupo = useNombreGrupo();
  const [vista, setVista] = useState<Vista>("personas");
  const [grupo, setGrupo] = useState("");
  const [soloFalta, setSoloFalta] = useState(true);
  const [elegidos, setElegidos] = useState<string[]>([]);
  const [escribiendo, setEscribiendo] = useState(false);
  const [mensaje, setMensaje] = useState<Mensaje | null>(null);
  const grupos = [...new Set(datos.miembros.map((m) => m.grupo ?? ""))].sort((a, b) => nombreGrupo(a).localeCompare(nombreGrupo(b)));
  const delGrupo = datos.miembros.filter((m) => !grupo || m.grupo === grupo);
  const conFalta = delGrupo.filter((m) => m.porCompletar);
  const visibles = [...(soloFalta ? conFalta : delGrupo)].sort((a, b) => b.porCompletar - a.porCompletar);
  // Lo que deja de verse también deja de estar elegido.
  const marcados = visibles.filter((m) => m.recordable && elegidos.includes(m.id));
  const posibles = visibles.filter((m) => m.recordable && m.porCompletar);
  const todos = posibles.length > 0 && posibles.every((m) => elegidos.includes(m.id));

  return (
    <>
      <div className="encabezado">
        <h1>Seguimiento</h1>
        <Selector<Vista>
          etiqueta="Qué ver"
          valor={vista}
          onCambio={setVista}
          opciones={[
            { valor: "personas", nombre: "Personas" },
            { valor: "grupos", nombre: "Grupos" },
            { valor: "semilleros", nombre: "Semilleros" },
            { valor: "administradores", nombre: "Administran" },
          ]}
        />
      </div>
      {vista === "grupos" ? (
        <Grupos avisar={setMensaje} />
      ) : vista === "semilleros" ? (
        <Semilleros avisar={setMensaje} />
      ) : vista === "administradores" ? (
        <Administradores lista={administradores} avisar={setMensaje} />
      ) : !datos.miembros.length ? (
        <div className="vacio">
          <span className="ficha-icono">
            <Icono nombre="grupo" tamano={34} />
          </span>
          <h2>Nadie comparte su avance todavía</h2>
          <p className="sutil">Cada persona decide. Se activa en Mi perfil, en «Mi grupo de investigación».</p>
          {datos.sinCompartir ? <p className="sutil">{personas(datos.sinCompartir)} con grupo {datos.sinCompartir === 1 ? "no lo comparte" : "no lo comparten"}.</p> : null}
        </div>
      ) : (
        <>
          <dl className="seg-cifras">
            <div>
              <dt>Comparten su avance</dt>
              <dd>{delGrupo.length}</dd>
            </div>
            <div data-tono="falta">
              <dt>Tienen algo por completar</dt>
              <dd>{conFalta.length}</dd>
            </div>
            <div>
              <dt>Productos ya en CvLAC</dt>
              <dd>{delGrupo.reduce((n, m) => n + m.enCvlac, 0)}</dd>
            </div>
          </dl>
          <div className="seg-filtros">
            <label>
              <span className="sr-only">Grupo</span>
              <select className="entrada" value={grupo} onChange={(e) => setGrupo(e.target.value)}>
                <option value="">Todos los grupos</option>
                {grupos.filter(Boolean).map((g) => (
                  <option key={g} value={g}>
                    {nombreGrupo(g)}
                  </option>
                ))}
              </select>
            </label>
            <label className="seg-casilla">
              <input type="checkbox" checked={soloFalta} onChange={(e) => setSoloFalta(e.target.checked)} />
              Solo a quienes les falta algo
            </label>
            {posibles.length > 1 ? (
              <button type="button" className="btn btn-fantasma btn-sm" onClick={() => setElegidos(todos ? [] : posibles.map((m) => m.id))}>
                {todos ? "Quitar todos" : "Elegir todos"}
              </button>
            ) : null}
          </div>
          <ul className="seg-lista">
            {visibles.map((m) => (
              <Persona key={m.id} m={m} elegido={marcados.includes(m)} alternar={() => setElegidos((l) => (l.includes(m.id) ? l.filter((x) => x !== m.id) : [...l, m.id]))} />
            ))}
          </ul>
          {!visibles.length ? <p className="sutil">A nadie le falta nada aquí.</p> : null}
          <p className="sutil seg-nota">
            Lo que falta para cada reconocimiento sale de los requisitos de MinCiencias y de lo que la persona ya tiene en CvLAC. {datos.sinCompartir ? `${personas(datos.sinCompartir)} con grupo ${datos.sinCompartir === 1 ? "no comparte" : "no comparten"} su avance.` : ""}
          </p>
          {marcados.length ? (
            <div className="seg-barra" role="region" aria-label="Personas elegidas">
              <span>{personas(marcados.length)}</span>
              <button type="button" className="btn btn-primario" onClick={() => setEscribiendo(true)}>
                <Icono nombre="correo" tamano={18} />
                Recordarles
              </button>
            </div>
          ) : null}
        </>
      )}
      {escribiendo ? (
        <Escribir
          para={marcados}
          cerrar={() => setEscribiendo(false)}
          alEnviar={(enviados, omitidos) => {
            setEscribiendo(false);
            setElegidos([]);
            setMensaje({ tipo: enviados ? "ok" : "error", texto: [enviados ? `Recordatorio enviado a ${personas(enviados)}.` : "No se envió ninguno.", omitidos ? `A ${personas(omitidos)} no, porque ya recibió uno hace poco o dejó de compartir.` : ""].filter(Boolean).join(" ") });
            router.refresh();
          }}
        />
      ) : null}
      <AvisoFlotante mensaje={mensaje} cerrar={() => setMensaje(null)} />
    </>
  );
}

function Persona({ m, elegido, alternar }: { m: Miembro; elegido: boolean; alternar: () => void }) {
  const nombreGrupo = useNombreGrupo();
  const { estadistica } = useInvestigacion();
  // Solo donde ya tiene algo empezado: es lo que se le puede pedir hoy.
  const aportes = aportesDe(estadistica(m.grupo), m.zonas).filter((a) => frase(a));
  const total = m.porCompletar + m.porLlevar + m.enCvlac;
  const parte = (n: number) => ({ flexGrow: n });
  return (
    <li className="seg-persona" data-elegido={elegido || undefined}>
      <input id={`seg-${m.id}`} type="checkbox" checked={elegido} disabled={!m.recordable} onChange={alternar} />
      <span className="seg-letras" aria-hidden="true">
        {inicialesDe(m.nombre)}
      </span>
      <label className="seg-quien" htmlFor={`seg-${m.id}`}>
        <b>{m.nombre}</b>
        <span>{nombreGrupo(m.grupo)}</span>
      </label>
      <div className="seg-avance">
        <span className="seg-tira" role="img" aria-label={`${m.porCompletar} por completar, ${m.porLlevar} por llevar a CvLAC y ${m.enCvlac} en CvLAC, de ${total}`}>
          {m.porCompletar ? <i data-tono="falta" style={parte(m.porCompletar)} /> : null}
          {m.porLlevar ? <i data-tono="listo" style={parte(m.porLlevar)} /> : null}
          {m.enCvlac ? <i data-tono="hecho" style={parte(m.enCvlac)} /> : null}
        </span>
        <span>{!total ? "Aún no registra nada" : m.porCompletar ? `${m.porCompletar} por completar` : m.porLlevar ? `${m.porLlevar} por llevar a CvLAC` : "Al día"}</span>
      </div>
      {m.camino.faltan.length || aportes.length ? (
        <div className="seg-camino">
          {m.camino.faltan.length ? (
            <p>
              <b>Para {m.camino.nivel}</b> {m.camino.faltan.join(". ")}.
            </p>
          ) : null}
          {aportes.length ? (
            <p>
              <b>Para su grupo</b> {aportes.map((a) => `${a.zona.nombre}: tiene ${frase(a)}`).join(". ")}.
            </p>
          ) : null}
        </div>
      ) : null}
      {m.faltan.length || m.recordadoEn ? (
        <details>
          <summary>
            {m.faltan.length ? "Ver qué le falta" : "Ver detalle"}
            {m.recordable ? "" : ", ya se le recordó"}
          </summary>
          <ul>
            {m.faltan.map((f, i) => (
              <li key={i}>
                <b>{f.titulo}</b>
                <span>
                  {f.tipo}. Falta: {f.datos.slice(0, 6).map(minuscula).join(", ")}
                  {f.datos.length > 6 ? ` y ${f.datos.length - 6} más` : ""}
                </span>
              </li>
            ))}
          </ul>
          {m.sinSoporte ? <p className="sutil">{m.sinSoporte === 1 ? "1 registro espera" : `${m.sinSoporte} registros esperan`} su soporte.</p> : null}
          {m.recordadoEn ? <p className="sutil">Último recordatorio: {cuandoEs(diaLocal(0, new Date(m.recordadoEn)), diaLocal()).toLowerCase()}.{m.recordable ? "" : ` Se puede repetir pasados ${DIAS_ENTRE_AVISOS} días.`}</p> : null}
        </details>
      ) : null}
    </li>
  );
}

function Escribir({ para, cerrar, alEnviar }: { para: Miembro[]; cerrar: () => void; alEnviar: (enviados: number, omitidos: number) => void }) {
  const { estadistica } = useInvestigacion();
  // A una sola persona se le puede decir qué suyo ayuda más.
  const aporte = para.length === 1 ? aportesDe(estadistica(para[0]!.grupo), para[0]!.zonas).find((a) => frase(a)) : undefined;
  const [texto, setTexto] = useState(
    `Completa los datos que faltan en tus registros y llévalos a CvLAC, para que tu grupo pueda vincularlos.${aporte ? ` En ${aporte.zona.nombre.toLowerCase()} tienes ${frase(aporte)}, y a tu grupo le ayuda.` : ""}`,
  );
  const [dias, setDias] = useState<number>(7);
  const [error, setError] = useState<string | null>(null);
  const [pendiente, iniciar] = useTransition();
  return (
    <Lamina titulo={`Recordar a ${personas(para.length)}`} cerrar={cerrar}>
      <form
        className="pila"
        onSubmit={(e) => {
          e.preventDefault();
          iniciar(async () => {
            const r = await recordarMiembros({ ids: para.map((m) => m.id), mensaje: texto, dias });
            if (r.ok) return alEnviar(r.datos.enviados.length, r.datos.omitidos);
            setError(Object.values(r.errores).flat()[0] ?? r.mensaje);
          });
        }}
      >
        <p>{para.map((m) => m.nombre).slice(0, 5).join(", ")}{para.length > 5 ? ` y ${para.length - 5} más` : ""}</p>
        <div className="campo">
          <label htmlFor="seg-texto">Tu mensaje</label>
          <textarea id="seg-texto" className="entrada" rows={5} maxLength={MAXIMO_MENSAJE} value={texto} onChange={(e) => setTexto(e.target.value)} />
        </div>
        <div className="campo">
          <label htmlFor="seg-dias">Plazo</label>
          <select id="seg-dias" className="entrada" value={dias} onChange={(e) => setDias(Number(e.target.value))}>
            {PLAZOS_AVISO.map((n) => (
              <option key={n} value={n}>
                {n === 7 ? "1 semana" : `${n} días`}
              </option>
            ))}
          </select>
        </div>
        <p className="sutil">Les queda en su agenda de Trayecta y les llega por correo en el próximo envío del día.</p>
        {error ? <p className="error-campo" role="alert">{error}</p> : null}
        <div className="paso-pie">
          <button type="button" className="btn btn-fantasma" onClick={cerrar}>
            Cancelar
          </button>
          <button type="submit" className="btn btn-primario" disabled={pendiente || !texto.trim()}>
            {pendiente ? "Enviando…" : "Enviar recordatorio"}
          </button>
        </div>
      </form>
    </Lamina>
  );
}
