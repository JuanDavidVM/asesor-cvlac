"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { fechaCorta } from "@/components/ui";
import { DatosDeGrupo } from "@/components/grupo";
import { Icono } from "@/components/iconos";
import { useInvestigacion } from "@/components/investigacion";
import { Lamina } from "@/components/lamina";
import { Reforzar } from "@/components/reforzar";
import type { Mensaje } from "@/components/tarjeta";
import { Campo } from "@/components/ui";
import { actualizarGrupo, agregarGrupo, guardarSemillero, retirarGrupo, retirarSemillero } from "@/features/grupos/acciones";
import { nombreCategoria } from "@/features/grupos/grupos";
import { FACULTADES, type Semillero } from "@/features/grupos/semilleros";

type Avisar = (m: Mensaje) => void;

/** Los grupos y qué conviene reforzar en cada uno. Se alimentan de GrupLAC. */
export function Grupos({ avisar }: { avisar: Avisar }) {
  const router = useRouter();
  const { grupos, grupo, estadistica } = useInvestigacion();
  const [viendo, setViendo] = useState<string | null>(null);
  const [agregando, setAgregando] = useState(false);
  const [avance, setAvance] = useState<{ van: number; de: number } | null>(null);
  const [quitar, setQuitar] = useState(false);
  const [pendiente, iniciar] = useTransition();
  const g = grupo(viendo);
  const masViejo = grupos.reduce((m, x) => (x.leido < m ? x.leido : m), grupos[0]?.leido ?? "");

  async function actualizar() {
    let van = 0;
    const fallaron: string[] = [];
    setAvance({ van, de: grupos.length });
    const cola = [...grupos];
    // De a dos: el servidor de GrupLAC no aguanta más.
    await Promise.all(
      [1, 2].map(async () => {
        for (let x = cola.shift(); x; x = cola.shift()) {
          const r = await actualizarGrupo({ clave: x.clave }).catch(() => null);
          if (!r?.ok) fallaron.push(x.nombre);
          van += 1;
          setAvance({ van, de: grupos.length });
        }
      }),
    );
    setAvance(null);
    router.refresh();
    avisar(fallaron.length ? { tipo: "error", texto: `GrupLAC no respondió para ${fallaron.join(", ")}. Conservan sus datos anteriores.` } : { tipo: "ok", texto: "Grupos al día con GrupLAC." });
  }

  return (
    <>
      <div className="seg-filtros">
        <p className="sutil">{avance ? `Leyendo GrupLAC: ${avance.van} de ${avance.de}` : `Leído de GrupLAC el ${fechaCorta(masViejo)}. Se actualiza solo cada semana.`}</p>
        <div className="seg-acciones">
          <button type="button" className="btn btn-secundario btn-sm" onClick={actualizar} disabled={avance !== null}>
            {avance ? "Actualizando…" : "Actualizar ahora"}
          </button>
          <button type="button" className="btn btn-primario btn-sm" onClick={() => setAgregando(true)}>
            <Icono nombre="mas" tamano={16} />
            Agregar grupo
          </button>
        </div>
      </div>
      <ul className="perfil-grupos seg-grupos">
        {grupos.map((x) => {
          const e = estadistica(x.clave);
          return (
            <li key={x.clave}>
              <button type="button" onClick={() => setViendo(x.clave)}>
                <span aria-hidden="true">{x.categoria ?? "N"}</span>
                <span>
                  <b>{x.nombre}</b>
                  <span>{e ? (e.reforzar.length ? `Tiene menos que los otros en ${e.reforzar.map((z) => z.zona.nombre.toLowerCase()).join(", ")}` : "Parejo con los otros grupos") : "Nuevo: aún sin comparar"}</span>
                </span>
                <Icono nombre="seguir" tamano={18} />
              </button>
            </li>
          );
        })}
      </ul>
      {g ? (
        <Lamina
          titulo={g.nombre}
          cerrar={() => {
            setViendo(null);
            setQuitar(false);
          }}
        >
          <div className="pila">
            <p className="sutil">
              {g.completo ? `${g.completo}. ` : ""}
              {nombreCategoria(g.categoria)}.
            </p>
            <Reforzar grupo={g} />
            <DatosDeGrupo grupo={g} />
            <div className="paso-pie">
              {quitar ? (
                <>
                  <span role="alert">¿Quitarlo de la app?</span>
                  <button type="button" className="btn btn-fantasma btn-sm" onClick={() => setQuitar(false)}>
                    Conservar
                  </button>
                  <button
                    type="button"
                    className="btn btn-peligro btn-sm"
                    disabled={pendiente}
                    onClick={() =>
                      iniciar(async () => {
                        const r = await retirarGrupo({ clave: g.clave });
                        if (!r.ok) return avisar({ tipo: "error", texto: r.mensaje });
                        setViendo(null);
                        setQuitar(false);
                        avisar({ tipo: "ok", texto: `${g.nombre} ya no se muestra. Para que vuelva, agrégalo con su enlace.` });
                      })
                    }
                  >
                    Quitar
                  </button>
                </>
              ) : (
                <button type="button" className="btn btn-fantasma btn-sm" onClick={() => setQuitar(true)}>
                  Quitar de la app
                </button>
              )}
            </div>
          </div>
        </Lamina>
      ) : null}
      {agregando ? (
        <Agregar
          cerrar={() => setAgregando(false)}
          listo={(nombre) => {
            setAgregando(false);
            avisar({ tipo: "ok", texto: `${nombre} agregado. Ya sale en la portada y en los perfiles.` });
          }}
        />
      ) : null}
    </>
  );
}

function Agregar({ cerrar, listo }: { cerrar: () => void; listo: (nombre: string) => void }) {
  const [v, setV] = useState({ enlace: "", que: "", pagina: "" });
  const [errores, setErrores] = useState<Record<string, string[]>>({});
  const [general, setGeneral] = useState<string | null>(null);
  const [pendiente, iniciar] = useTransition();
  const poner = (k: keyof typeof v) => (e: React.ChangeEvent<HTMLInputElement>) => setV((s) => ({ ...s, [k]: e.target.value }));
  return (
    <Lamina titulo="Agregar un grupo" cerrar={cerrar}>
      <form
        className="pila"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          iniciar(async () => {
            const r = await agregarGrupo(v);
            if (r.ok) return listo(r.datos.grupo.nombre);
            setErrores(r.errores);
            setGeneral(Object.keys(r.errores).length ? null : r.mensaje);
          });
        }}
      >
        <p className="sutil">Trayecta trae de GrupLAC el nombre, la categoría, las líneas y la producción.</p>
        <Campo etiqueta="Enlace del grupo en GrupLAC" name="enlace" value={v.enlace} onChange={poner("enlace")} placeholder="https://scienti.minciencias.gov.co/gruplac/…nro=" errores={errores.enlace} />
        <Campo etiqueta="Qué investiga, en una frase" name="que" value={v.que} onChange={poner("que")} maxLength={240} errores={errores.que} />
        <Campo etiqueta="Su página en Unicamacho, si tiene" name="pagina" value={v.pagina} onChange={poner("pagina")} maxLength={500} placeholder="https://" errores={errores.pagina} />
        {general ? (
          <p className="error-campo" role="alert">
            {general}
          </p>
        ) : null}
        <div className="paso-pie">
          <button type="submit" className="btn btn-primario" disabled={pendiente}>
            {pendiente ? "Leyendo GrupLAC…" : "Agregar"}
          </button>
        </div>
      </form>
    </Lamina>
  );
}

const VACIO: Omit<Semillero, "clave"> & { clave: string | null } = { clave: null, nombre: "", facultad: FACULTADES[0], linea: "", grupo: null, folleto: null };

export function Semilleros({ avisar }: { avisar: Avisar }) {
  const { semilleros, grupos, grupo } = useInvestigacion();
  const [editando, setEditando] = useState<typeof VACIO | null>(null);
  const sinGrupo = semilleros.filter((x) => !grupo(x.grupo)).length;
  const orden = [...semilleros].sort((a, b) => Number(Boolean(grupo(a.grupo))) - Number(Boolean(grupo(b.grupo))));
  return (
    <>
      <div className="seg-filtros">
        <p className="sutil">
          {semilleros.length} semilleros{sinGrupo ? `, ${sinGrupo} sin grupo asignado` : ""}.
        </p>
        <div className="seg-acciones">
          <button type="button" className="btn btn-primario btn-sm" onClick={() => setEditando(VACIO)}>
            <Icono nombre="mas" tamano={16} />
            Agregar semillero
          </button>
        </div>
      </div>
      <ul className="perfil-grupos seg-grupos">
        {orden.map((x) => (
          <li key={x.clave}>
            <button type="button" onClick={() => setEditando(x)}>
              <span aria-hidden="true">
                <Icono nombre="var" tamano={22} />
              </span>
              <span>
                <b>{x.nombre}</b>
                <span data-tono={grupo(x.grupo) ? undefined : "falta"}>{grupo(x.grupo) ? `${grupo(x.grupo)!.nombre}, ${x.facultad}` : `Sin grupo, ${x.facultad}`}</span>
              </span>
              <Icono nombre="editar" tamano={18} />
            </button>
          </li>
        ))}
      </ul>
      {editando ? <EditarSemillero key={editando.clave ?? "nuevo"} inicial={editando} grupos={grupos} cerrar={() => setEditando(null)} avisar={avisar} /> : null}
    </>
  );
}

function EditarSemillero({ inicial, grupos, cerrar, avisar }: { inicial: typeof VACIO; grupos: { clave: string; nombre: string }[]; cerrar: () => void; avisar: Avisar }) {
  const [v, setV] = useState(inicial);
  const [errores, setErrores] = useState<Record<string, string[]>>({});
  const [pendiente, iniciar] = useTransition();
  return (
    <Lamina titulo={inicial.clave ? inicial.nombre : "Agregar un semillero"} cerrar={cerrar} sinGuardar={JSON.stringify(v) !== JSON.stringify(inicial) && "Tienes cambios sin guardar."}>
      <form
        className="pila"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          iniciar(async () => {
            const r = await guardarSemillero(v);
            if (r.ok) {
              cerrar();
              return avisar({ tipo: "ok", texto: "Semillero guardado." });
            }
            setErrores(r.errores);
            if (!Object.keys(r.errores).length) avisar({ tipo: "error", texto: r.mensaje });
          });
        }}
      >
        <Campo etiqueta="Nombre" name="nombre" value={v.nombre} onChange={(e) => setV({ ...v, nombre: e.target.value })} maxLength={120} errores={errores.nombre} />
        <div className="campo">
          <label htmlFor="sem-grupo">Grupo de investigación</label>
          <select id="sem-grupo" className="entrada" value={v.grupo ?? ""} onChange={(e) => setV({ ...v, grupo: e.target.value || null })}>
            <option value="">Sin asignar</option>
            {grupos.map((g) => (
              <option key={g.clave} value={g.clave}>
                {g.nombre}
              </option>
            ))}
          </select>
          {errores.grupo ? <span className="error-campo">{errores.grupo.join(" ")}</span> : null}
        </div>
        <div className="campo">
          <label htmlFor="sem-facultad">Facultad</label>
          <select id="sem-facultad" className="entrada" value={v.facultad} onChange={(e) => setV({ ...v, facultad: e.target.value })}>
            {FACULTADES.map((f) => (
              <option key={f}>{f}</option>
            ))}
          </select>
        </div>
        <Campo etiqueta="Qué investiga" name="linea" value={v.linea} onChange={(e) => setV({ ...v, linea: e.target.value })} maxLength={240} errores={errores.linea} />
        <Campo etiqueta="Enlace al folleto, si tiene" name="folleto" value={v.folleto ?? ""} onChange={(e) => setV({ ...v, folleto: e.target.value || null })} maxLength={500} placeholder="https://" errores={errores.folleto} />
        <div className="paso-pie">
          {inicial.clave ? (
            <button
              type="button"
              className="btn btn-fantasma"
              disabled={pendiente}
              onClick={() =>
                iniciar(async () => {
                  const r = await retirarSemillero({ clave: inicial.clave });
                  cerrar();
                  avisar(r.ok ? { tipo: "ok", texto: `${inicial.nombre} ya no se muestra.` } : { tipo: "error", texto: r.mensaje });
                })
              }
            >
              Quitar
            </button>
          ) : null}
          <button type="submit" className="btn btn-primario" disabled={pendiente}>
            {pendiente ? "Guardando…" : "Guardar"}
          </button>
        </div>
      </form>
    </Lamina>
  );
}
