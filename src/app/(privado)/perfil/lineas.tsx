"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { Aviso, CajaCampo, Campo } from "@/components/ui";
import type { Linea } from "@/features/lineas/casos-de-uso";
import { actualizarLinea, borrarLinea, crearLinea } from "@/features/lineas/acciones";
import { MAXIMO_NOMBRE_LINEA, MAXIMO_OBJETO_LINEA } from "@/features/perfil/limites";

interface Borrador {
  nombre: string;
  activa: boolean;
  objeto: string;
}

const VACIA: Borrador = { nombre: "", activa: true, objeto: "" };

/** Líneas de investigación: los tres campos que CvLAC exige. */
export function Lineas({ lineas }: { lineas: Linea[] }) {
  const router = useRouter();
  const [editando, setEditando] = useState<string | "nueva" | null>(lineas.length === 0 ? "nueva" : null);
  const [aviso, setAviso] = useState<{ tipo: "ok" | "error"; texto: string } | null>(null);
  const [, iniciar] = useTransition();

  function borrar(linea: Linea) {
    if (!window.confirm(`¿Borrar la línea «${linea.nombre}»?`)) return;
    iniciar(async () => {
      const r = await borrarLinea(linea.id);
      setAviso(r.ok ? { tipo: "ok", texto: "Línea borrada." } : { tipo: "error", texto: r.mensaje });
      router.refresh();
    });
  }

  return (
    <section className="panel pila" aria-labelledby="p-lineas" id="lineas">
      <div className="seccion-titulo">
        <h2 id="p-lineas">Líneas de investigación</h2>
        {editando !== "nueva" ? (
          <button type="button" className="btn btn-secundario btn-sm" onClick={() => setEditando("nueva")}>
            Añadir línea
          </button>
        ) : null}
      </div>
      {aviso ? <Aviso tipo={aviso.tipo}>{aviso.texto}</Aviso> : null}

      {lineas.length > 0 ? (
        <ul className="lista-simple">
          {lineas.map((linea) =>
            editando === linea.id ? (
              <li key={linea.id}>
                <EditorLinea
                  inicial={{ nombre: linea.nombre, activa: linea.activa, objeto: linea.objeto }}
                  guardar={(b) => actualizarLinea(linea.id, b)}
                  listo={(texto) => {
                    setEditando(null);
                    setAviso({ tipo: "ok", texto });
                    router.refresh();
                  }}
                  cancelar={() => setEditando(null)}
                />
              </li>
            ) : (
              <li key={linea.id}>
                <div className="crece">
                  <b>{linea.nombre}</b>
                  <span className="sutil"> · {linea.activa ? "Activa" : "Inactiva"}</span>
                  <div className="muted" style={{ fontSize: 14 }}>
                    {linea.objeto}
                  </div>
                </div>
                <div className="fila">
                  <button type="button" className="btn btn-fantasma btn-sm" onClick={() => setEditando(linea.id)}>
                    Editar
                  </button>
                  <button type="button" className="btn btn-peligro btn-sm" onClick={() => borrar(linea)}>
                    Borrar
                  </button>
                </div>
              </li>
            ),
          )}
        </ul>
      ) : editando !== "nueva" ? (
        <p className="muted">Aún no tienes líneas registradas.</p>
      ) : null}

      {editando === "nueva" ? (
        <EditorLinea
          inicial={VACIA}
          guardar={(b) => crearLinea(b)}
          listo={(texto) => {
            setEditando(null);
            setAviso({ tipo: "ok", texto });
            router.refresh();
          }}
          cancelar={lineas.length > 0 ? () => setEditando(null) : undefined}
        />
      ) : null}
    </section>
  );
}

function EditorLinea({
  inicial,
  guardar,
  listo,
  cancelar,
}: {
  inicial: Borrador;
  guardar: (b: Borrador) => Promise<{ ok: true } | { ok: false; mensaje: string; errores: Record<string, string[]> }>;
  listo: (texto: string) => void;
  cancelar: (() => void) | undefined;
}) {
  const [b, setB] = useState(inicial);
  const [errores, setErrores] = useState<Record<string, string[]>>({});
  const [error, setError] = useState<string | null>(null);
  const [guardando, iniciar] = useTransition();

  function enviar(e: React.FormEvent) {
    e.preventDefault();
    iniciar(async () => {
      const r = await guardar(b);
      if (r.ok) listo("Línea guardada.");
      else {
        setErrores(r.errores);
        setError(Object.keys(r.errores).length ? null : r.mensaje);
      }
    });
  }

  return (
    <form className="pila" onSubmit={enviar} noValidate style={{ width: "100%" }}>
      {error ? <Aviso tipo="error">{error}</Aviso> : null}
      <Campo
        etiqueta="Nombre de la línea"
        name="nombre"
        id="campo-linea-nombre"
        required
        value={b.nombre}
        maxLength={MAXIMO_NOMBRE_LINEA}
        onChange={(e) => setB({ ...b, nombre: e.target.value })}
        errores={errores.nombre}
      />
      <CajaCampo etiqueta="Objeto o dominio de la línea" idCampo="campo-linea-objeto" required errores={errores.objeto}>
        {(describe) => (
          <textarea
            id="campo-linea-objeto"
            className="entrada"
            rows={3}
            required
            maxLength={MAXIMO_OBJETO_LINEA}
            aria-describedby={describe}
            value={b.objeto}
            onChange={(e) => setB({ ...b, objeto: e.target.value })}
          />
        )}
      </CajaCampo>
      <label className="fila" style={{ gap: 8 }}>
        <input type="checkbox" checked={b.activa} onChange={(e) => setB({ ...b, activa: e.target.checked })} />
        Línea activa
      </label>
      <div className="fila">
        <button className="btn btn-primario btn-sm" type="submit" disabled={guardando}>
          {guardando ? "Guardando…" : "Guardar línea"}
        </button>
        {cancelar ? (
          <button type="button" className="btn btn-fantasma btn-sm" onClick={cancelar}>
            Cancelar
          </button>
        ) : null}
      </div>
    </form>
  );
}
