"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";

import { Aviso, PildoraEstado, fechaCorta } from "@/components/ui";
import { ESTADOS_CHECKLIST, type EstadoChecklist, type ResumenChecklist } from "@/features/comun/checklist";
import { borrarProducto, marcarProductoReportado } from "@/features/productos/acciones";
import type { Producto } from "@/features/productos/casos-de-uso";
import { FAMILIAS, tipoProducto, type Familia } from "@/features/productos/catalogo";

const FILTROS: { clave: EstadoChecklist | "todos"; texto: string }[] = [
  { clave: "todos", texto: "Todos" },
  ...ESTADOS_CHECKLIST.map((e) => ({ clave: e, texto: { pendiente: "Pendientes", preparado: "Preparados", reportado: "Reportados" }[e] })),
];

/** Faltantes que se muestran en la lista; el resto se ve al abrir el producto. */
const MAXIMO_FALTANTES = 4;

const normalizar = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

/**
 * Los productos sueltos agrupados por familia; los que van dentro de otro se
 * cuentan en su padre. Las acciones del servidor comprueban sesión y propiedad.
 */
export function ListaProductos({ productos, resumen, guardado }: { productos: Producto[]; resumen: ResumenChecklist; guardado: string | null }) {
  const router = useRouter();
  const [estado, setEstado] = useState<EstadoChecklist | "todos">("todos");
  const [busqueda, setBusqueda] = useState("");
  const [aviso, setAviso] = useState<{ tipo: "ok" | "error"; texto: string } | null>(guardado ? { tipo: "ok", texto: "Producto guardado." } : null);
  const [ocupado, setOcupado] = useState<string | null>(null);
  const [, iniciar] = useTransition();

  const hijos = useMemo(() => {
    const conteo = new Map<string, number>();
    for (const p of productos) if (p.padreId) conteo.set(p.padreId, (conteo.get(p.padreId) ?? 0) + 1);
    return conteo;
  }, [productos]);

  const grupos = useMemo(() => {
    const q = normalizar(busqueda.trim());
    const visibles = productos.filter(
      (p) => !p.padreId && (estado === "todos" || p.checklist.estado === estado) && (!q || normalizar(`${p.titulo} ${tipoProducto(p.tipo)?.nombre ?? ""}`).includes(q)),
    );
    return (Object.keys(FAMILIAS) as Familia[])
      .map((f) => ({ familia: f, productos: visibles.filter((p) => (tipoProducto(p.tipo)?.familia ?? "otros") === f) }))
      .filter((g) => g.productos.length > 0);
  }, [productos, estado, busqueda]);

  function actuar(id: string, accion: () => Promise<{ ok: boolean; mensaje?: string }>, exito: string) {
    setOcupado(id);
    iniciar(async () => {
      const r = await accion();
      setOcupado(null);
      setAviso(r.ok ? { tipo: "ok", texto: exito } : { tipo: "error", texto: r.mensaje ?? "No se pudo completar." });
      router.refresh();
    });
  }

  function borrar(p: Producto) {
    const n = hijos.get(p.id) ?? 0;
    const extra = n === 1 ? " También se borra el producto que tiene dentro." : n ? ` También se borran los ${n} productos que tiene dentro.` : "";
    if (!window.confirm(`¿Borrar «${p.titulo}»?${extra} No se puede deshacer.`)) return;
    actuar(p.id, () => borrarProducto(p.id), "Producto borrado.");
  }

  const conteo = (clave: EstadoChecklist | "todos") => (clave === "todos" ? resumen.total : resumen[clave]);
  const sueltos = productos.filter((p) => !p.padreId).length;

  return (
    <div className="pila">
      {aviso ? <Aviso tipo={aviso.tipo}>{aviso.texto}</Aviso> : null}
      {sueltos > 0 ? (
        <div className="barra-herramientas">
          <input
            className="entrada"
            type="search"
            placeholder="Buscar por nombre o tipo…"
            aria-label="Buscar productos"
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
      ) : null}

      {grupos.length === 0 ? (
        <div className="panel vacio">
          {sueltos === 0 ? (
            <>
              <p>Aún no tienes productos registrados.</p>
              <Link className="btn btn-primario" href="/produccion/nuevo">
                Registrar el primero
              </Link>
            </>
          ) : (
            <p>Ningún producto coincide con el filtro.</p>
          )}
        </div>
      ) : (
        grupos.map((g) => (
          <section key={g.familia} className="pila" aria-labelledby={`fam-${g.familia}`}>
            <h2 id={`fam-${g.familia}`} className="grupo-titulo">
              {FAMILIAS[g.familia]}
            </h2>
            <ul className="registros pub-lista">
              {g.productos.map((p) => {
                const tipo = tipoProducto(p.tipo);
                const obligatorios = p.checklist.faltantes.filter((f) => f.obligatorio);
                const reportado = p.checklist.estado === "reportado";
                const n = hijos.get(p.id) ?? 0;
                return (
                  <li key={p.id} className="registro pub-fila" data-resaltada={p.id === guardado || undefined}>
                    <div className="pub-datos">
                      <Link href={`/produccion/${p.id}`} className="pub-titulo">
                        {p.titulo}
                      </Link>
                      <div className="sutil">
                        {tipo?.nombre ?? p.tipo}
                        {p.anio ? ` · ${p.anio}` : ""}
                        {n ? ` · ${n} ${n === 1 ? "producto" : "productos"}` : ""}
                        {reportado && p.reportadoEn ? ` · reportado el ${fechaCorta(p.reportadoEn)}` : ""}
                      </div>
                      {obligatorios.length ? (
                        <div className="chips" style={{ marginTop: 6 }}>
                          {obligatorios.slice(0, MAXIMO_FALTANTES).map((f) => (
                            <Link key={f.campo} className="faltante" href={`/produccion/${p.id}#campo-${f.campo}`}>
                              Falta: {f.etiqueta}
                            </Link>
                          ))}
                          {obligatorios.length > MAXIMO_FALTANTES ? (
                            <Link className="faltante" href={`/produccion/${p.id}`}>
                              y {obligatorios.length - MAXIMO_FALTANTES} más
                            </Link>
                          ) : null}
                        </div>
                      ) : null}
                    </div>
                    <PildoraEstado estado={p.checklist.estado} />
                    <div className="fila pub-acciones">
                      <button
                        type="button"
                        className="btn btn-secundario btn-sm"
                        disabled={ocupado === p.id}
                        onClick={() =>
                          actuar(
                            p.id,
                            () => marcarProductoReportado(p.id, { reportado: !reportado }),
                            reportado ? "Marca de reportado quitada." : "Marcado como reportado en CvLAC.",
                          )
                        }
                      >
                        {reportado ? "Quitar marca" : "Ya lo reporté"}
                      </button>
                      <Link className="btn btn-fantasma btn-sm" href={`/produccion/${p.id}`}>
                        Abrir
                      </Link>
                      <button type="button" className="btn btn-peligro btn-sm" disabled={ocupado === p.id} onClick={() => borrar(p)}>
                        Borrar
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        ))
      )}
    </div>
  );
}
