"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";

import { Aviso, PildoraEstado, fechaCorta } from "@/components/ui";
import type { Publicacion } from "@/features/publicaciones/casos-de-uso";
import { borrarPublicacion, marcarPublicacionReportada } from "@/features/publicaciones/acciones";
import { ESTADOS_CHECKLIST, type EstadoChecklist, type ResumenChecklist } from "@/features/publicaciones/checklist";
import { NOMBRES_TIPO } from "@/features/publicaciones/tipos";

const FILTROS: { clave: EstadoChecklist | "todas"; texto: string }[] = [
  { clave: "todas", texto: "Todas" },
  ...ESTADOS_CHECKLIST.map((e) => ({
    clave: e,
    texto: { pendiente: "Pendientes", preparado: "Preparadas", reportado: "Reportadas" }[e],
  })),
];

const normalizar = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

export function ListaPublicaciones({
  publicaciones,
  resumen,
  estadoInicial,
  guardada,
}: {
  publicaciones: Publicacion[];
  resumen: ResumenChecklist;
  estadoInicial: EstadoChecklist | "todas";
  guardada: string | null;
}) {
  const router = useRouter();
  const [estado, setEstado] = useState(estadoInicial);
  const [busqueda, setBusqueda] = useState("");
  const [aviso, setAviso] = useState<{ tipo: "ok" | "error"; texto: string } | null>(
    guardada ? { tipo: "ok", texto: "Publicación guardada." } : null,
  );
  const [ocupada, setOcupada] = useState<string | null>(null);
  const [, iniciar] = useTransition();

  const visibles = useMemo(() => {
    const q = normalizar(busqueda.trim());
    return publicaciones.filter(
      (p) =>
        (estado === "todas" || p.checklist.estado === estado) &&
        (!q || normalizar(`${p.titulo} ${p.revista ?? ""} ${p.evento ?? ""} ${p.editorial ?? ""} ${p.libro ?? ""}`).includes(q)),
    );
  }, [publicaciones, estado, busqueda]);

  function actuar(id: string, accion: () => Promise<{ ok: boolean; mensaje?: string }>, exito: string) {
    setOcupada(id);
    iniciar(async () => {
      const r = await accion();
      setOcupada(null);
      setAviso(r.ok ? { tipo: "ok", texto: exito } : { tipo: "error", texto: r.mensaje ?? "No se pudo completar." });
      router.refresh();
    });
  }

  function borrar(p: Publicacion) {
    if (!window.confirm(`¿Borrar «${p.titulo}»? No se puede deshacer.`)) return;
    actuar(p.id, () => borrarPublicacion(p.id), "Publicación borrada.");
  }

  const conteo = (clave: EstadoChecklist | "todas") => (clave === "todas" ? resumen.total : resumen[clave]);

  return (
    <div className="pila">
      {aviso ? <Aviso tipo={aviso.tipo}>{aviso.texto}</Aviso> : null}
      <div className="barra-herramientas">
        <input
          className="entrada"
          type="search"
          placeholder="Buscar por título, revista, evento…"
          aria-label="Buscar publicaciones"
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
          style={{ flex: "1 1 260px" }}
        />
        <div className="chips" role="group" aria-label="Filtrar por estado">
          {FILTROS.map((f) => (
            <button key={f.clave} type="button" className="chip" aria-pressed={estado === f.clave} onClick={() => setEstado(f.clave)}>
              {f.texto}
              <b>{conteo(f.clave)}</b>
            </button>
          ))}
        </div>
      </div>

      {visibles.length === 0 ? (
        <div className="panel vacio">
          {publicaciones.length === 0 ? (
            <>
              <p>Aún no tienes publicaciones.</p>
              <Link className="btn btn-primario" href="/publicaciones/nueva">
                Registrar la primera
              </Link>
            </>
          ) : (
            <p>Ninguna publicación coincide con el filtro.</p>
          )}
        </div>
      ) : (
        <ul className="registros pub-lista">
          {visibles.map((p) => {
            const obligatorios = p.checklist.faltantes.filter((f) => f.obligatorio);
            const reportada = p.checklist.estado === "reportado";
            return (
              <li key={p.id} className="registro pub-fila" data-resaltada={p.id === guardada || undefined}>
                <div className="pub-datos">
                  <Link href={`/publicaciones/${p.id}`} className="pub-titulo">
                    {p.titulo}
                  </Link>
                  <div className="sutil">
                    {NOMBRES_TIPO[p.tipo]} · {p.anio}
                    {p.revista ? ` · ${p.revista}` : p.evento ? ` · ${p.evento}` : p.editorial ? ` · ${p.editorial}` : ""}
                    {reportada && p.reportadoEn ? ` · reportada el ${fechaCorta(p.reportadoEn)}` : ""}
                  </div>
                  {obligatorios.length ? (
                    <div className="chips" style={{ marginTop: 6 }}>
                      {obligatorios.map((f) => (
                        <Link key={f.campo} className="faltante" href={`/publicaciones/${p.id}#campo-${f.campo}`}>
                          Falta: {f.etiqueta}
                        </Link>
                      ))}
                    </div>
                  ) : null}
                </div>
                <PildoraEstado estado={p.checklist.estado} />
                <div className="fila pub-acciones">
                  <button
                    type="button"
                    className="btn btn-secundario btn-sm"
                    disabled={ocupada === p.id}
                    onClick={() =>
                      actuar(
                        p.id,
                        () => marcarPublicacionReportada(p.id, { reportada: !reportada }),
                        reportada ? "Marca de reportada quitada." : "Marcada como reportada en CvLAC.",
                      )
                    }
                  >
                    {reportada ? "Quitar marca" : "Ya la reporté"}
                  </button>
                  <Link className="btn btn-fantasma btn-sm" href={`/publicaciones/${p.id}`}>
                    Editar
                  </Link>
                  <button type="button" className="btn btn-peligro btn-sm" disabled={ocupada === p.id} onClick={() => borrar(p)}>
                    Borrar
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
