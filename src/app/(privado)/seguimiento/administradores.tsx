"use client";

import { useState, useTransition } from "react";

import { Icono } from "@/components/iconos";
import { Lamina } from "@/components/lamina";
import type { Mensaje } from "@/components/tarjeta";
import { Campo, fechaCorta } from "@/components/ui";
import { nombrarAdministrador, retirarAdministrador } from "@/features/administradores/acciones";
import type { Administrador } from "@/features/administradores/tipos";

function origen(a: Administrador): string {
  if (a.fijo) return "Se puso desde la base de datos";
  return `${a.nombradoPor ? `Por ${a.nombradoPor}` : "Nombrado en la app"}${a.desde ? `, ${fechaCorta(a.desde)}` : ""}`;
}

/** Quién administra. El primero viene de la base; aquí se nombra y se quita a los demás. */
export function Administradores({ lista, avisar }: { lista: Administrador[]; avisar: (m: Mensaje) => void }) {
  const [nombrando, setNombrando] = useState(false);
  const [quitar, setQuitar] = useState<string | null>(null);
  const [pendiente, iniciar] = useTransition();
  return (
    <>
      <div className="seg-filtros">
        <p className="sutil">Publican en la portada, cuidan los grupos y ven a quienes comparten su avance.</p>
        <div className="seg-acciones">
          <button type="button" className="btn btn-primario btn-sm" onClick={() => setNombrando(true)}>
            <Icono nombre="mas" tamano={16} />
            Agregar administrador
          </button>
        </div>
      </div>
      <ul className="seg-lista">
        {lista.map((a) => (
          <li key={a.id} className="adm">
            <span className="seg-letras" aria-hidden="true">
              {a.nombre.split(/\s+/).slice(0, 2).map((p) => p[0]?.toUpperCase()).join("")}
            </span>
            <div>
              <b>
                {a.nombre}
                {a.yo ? " (tú)" : ""}
              </b>
              <span>{a.correo}</span>
              <span>{origen(a)}</span>
            </div>
            {a.fijo || a.yo ? null : quitar === a.id ? (
              <div className="adm-confirmar" role="alert">
                <span>¿Quitarle el permiso?</span>
                <button type="button" className="btn btn-fantasma btn-sm" onClick={() => setQuitar(null)}>
                  Conservar
                </button>
                <button
                  type="button"
                  className="btn btn-peligro btn-sm"
                  disabled={pendiente}
                  onClick={() =>
                    iniciar(async () => {
                      const r = await retirarAdministrador({ id: a.id });
                      setQuitar(null);
                      avisar(r.ok ? { tipo: "ok", texto: `${a.nombre} ya no administra.` } : { tipo: "error", texto: r.mensaje });
                    })
                  }
                >
                  Quitar
                </button>
              </div>
            ) : (
              <button type="button" className="btn btn-fantasma btn-sm" onClick={() => setQuitar(a.id)} aria-label={`Quitar a ${a.nombre}`}>
                Quitar
              </button>
            )}
          </li>
        ))}
      </ul>
      {nombrando ? (
        <Nombrar
          cerrar={() => setNombrando(false)}
          listo={(nombre) => {
            setNombrando(false);
            avisar({ tipo: "ok", texto: `${nombre} ya administra. Verá las opciones al recargar.` });
          }}
        />
      ) : null}
    </>
  );
}

function Nombrar({ cerrar, listo }: { cerrar: () => void; listo: (nombre: string) => void }) {
  const [correo, setCorreo] = useState("");
  const [error, setError] = useState<string[] | undefined>();
  const [pendiente, iniciar] = useTransition();
  return (
    <Lamina titulo="Agregar un administrador" cerrar={cerrar}>
      <form
        className="pila"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          iniciar(async () => {
            const r = await nombrarAdministrador({ correo });
            if (r.ok) return listo(r.datos.nombre);
            setError(r.errores.correo ?? [r.mensaje]);
          });
        }}
      >
        <p>Podrá hacer lo mismo que tú, también agregar y quitar administradores.</p>
        <Campo etiqueta="Correo de su cuenta en Trayecta" name="correo" type="email" autoComplete="off" value={correo} onChange={(e) => setCorreo(e.target.value)} placeholder="nombre@uniajc.edu.co" errores={error} />
        <div className="paso-pie">
          <button type="button" className="btn btn-fantasma" onClick={cerrar}>
            Cancelar
          </button>
          <button type="submit" className="btn btn-primario" disabled={pendiente || !correo.trim()}>
            {pendiente ? "Agregando…" : "Dar permiso"}
          </button>
        </div>
      </form>
    </Lamina>
  );
}
