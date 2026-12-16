"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";

import { Aviso, PildoraEstado, fechaCorta } from "@/components/ui";
import { ESTADOS_CHECKLIST, type Checklist, type EstadoChecklist, type ResumenChecklist } from "@/features/comun/checklist";

export interface FilaRegistro {
  id: string;
  titulo: string;
  detalle: string;
  checklist: Checklist;
  reportadoEn: Date | string | null;
}

/** Cómo se nombra la categoría: «formación» es femenino, «proyecto» masculino. */
export interface Nombres {
  singular: string;
  plural: string;
  femenino: boolean;
}

type Resultado = { ok: true } | { ok: false; mensaje: string };

const normalizar = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

/**
 * Lista de una categoría con filtros por estado, búsqueda, marca de reportado y
 * borrado. Las acciones del servidor comprueban sesión y propiedad; aquí solo
 * se llaman.
 */
export function ListaRegistros({
  filas,
  resumen,
  base,
  nombres,
  marcar,
  borrar,
  guardado,
  buscarPor,
}: {
  filas: FilaRegistro[];
  resumen: ResumenChecklist;
  /** Ruta de la categoría, como `/trayectoria/formacion`. */
  base: string;
  nombres: Nombres;
  marcar: (id: string, reportado: boolean) => Promise<Resultado>;
  borrar: (id: string) => Promise<Resultado>;
  guardado: string | null;
  buscarPor: string;
}) {
  const router = useRouter();
  const a = nombres.femenino ? "a" : "o";
  const [estado, setEstado] = useState<EstadoChecklist | "todas">("todas");
  const [busqueda, setBusqueda] = useState("");
  const [aviso, setAviso] = useState<{ tipo: "ok" | "error"; texto: string } | null>(
    guardado ? { tipo: "ok", texto: `${mayuscula(nombres.singular)} guardad${a}.` } : null,
  );
  const [ocupada, setOcupada] = useState<string | null>(null);
  const [, iniciar] = useTransition();

  const filtros: { clave: EstadoChecklist | "todas"; texto: string }[] = [
    { clave: "todas", texto: nombres.femenino ? "Todas" : "Todos" },
    ...ESTADOS_CHECKLIST.map((e) => ({
      clave: e,
      texto: { pendiente: "Pendientes", preparado: `Preparad${a}s`, reportado: `Reportad${a}s` }[e],
    })),
  ];

  const visibles = useMemo(() => {
    const q = normalizar(busqueda.trim());
    return filas.filter(
      (f) => (estado === "todas" || f.checklist.estado === estado) && (!q || normalizar(`${f.titulo} ${f.detalle}`).includes(q)),
    );
  }, [filas, estado, busqueda]);

  function actuar(id: string, accion: () => Promise<Resultado>, exito: string) {
    setOcupada(id);
    iniciar(async () => {
      const r = await accion();
      setOcupada(null);
      setAviso(r.ok ? { tipo: "ok", texto: exito } : { tipo: "error", texto: r.mensaje });
      router.refresh();
    });
  }

  const conteo = (clave: EstadoChecklist | "todas") => (clave === "todas" ? resumen.total : resumen[clave]);

  return (
    <div className="pila">
      {aviso ? <Aviso tipo={aviso.tipo}>{aviso.texto}</Aviso> : null}
      {filas.length > 0 ? (
        <div className="barra-herramientas">
          <input
            className="entrada"
            type="search"
            placeholder={`Buscar por ${buscarPor}…`}
            aria-label={`Buscar ${nombres.plural}`}
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            style={{ flex: "1 1 260px" }}
          />
          <div className="chips" role="group" aria-label="Filtrar por estado">
            {filtros.map((f) => (
              <button key={f.clave} type="button" className="chip" aria-pressed={estado === f.clave} onClick={() => setEstado(f.clave)}>
                {f.texto}
                <b>{conteo(f.clave)}</b>
              </button>
            ))}
          </div>
        </div>
      ) : null}

      {visibles.length === 0 ? (
        <div className="panel vacio">
          {filas.length === 0 ? (
            <>
              <p>Aún no tienes {nombres.plural}.</p>
              <Link className="btn btn-primario" href={`${base}/nueva`}>
                Registrar {nombres.femenino ? "la primera" : "el primero"}
              </Link>
            </>
          ) : (
            <p>
              Ningun{nombres.femenino ? "a" : ""} {nombres.singular} coincide con el filtro.
            </p>
          )}
        </div>
      ) : (
        <ul className="registros pub-lista">
          {visibles.map((f) => {
            const obligatorios = f.checklist.faltantes.filter((x) => x.obligatorio);
            const reportado = f.checklist.estado === "reportado";
            return (
              <li key={f.id} className="registro pub-fila" data-resaltada={f.id === guardado || undefined}>
                <div className="pub-datos">
                  <Link href={`${base}/${f.id}`} className="pub-titulo">
                    {f.titulo}
                  </Link>
                  <div className="sutil">
                    {f.detalle}
                    {reportado && f.reportadoEn ? ` · reportad${a} el ${fechaCorta(f.reportadoEn)}` : ""}
                  </div>
                  {obligatorios.length ? (
                    <div className="chips" style={{ marginTop: 6 }}>
                      {obligatorios.map((x) => (
                        <Link key={x.campo} className="faltante" href={`${base}/${f.id}#campo-${x.campo}`}>
                          Falta: {x.etiqueta}
                        </Link>
                      ))}
                    </div>
                  ) : null}
                </div>
                <PildoraEstado estado={f.checklist.estado} />
                <div className="fila pub-acciones">
                  <button
                    type="button"
                    className="btn btn-secundario btn-sm"
                    disabled={ocupada === f.id}
                    onClick={() =>
                      actuar(
                        f.id,
                        () => marcar(f.id, !reportado),
                        reportado ? "Marca de reportado quitada." : `Marcad${a} como reportad${a} en CvLAC.`,
                      )
                    }
                  >
                    {reportado ? "Quitar marca" : `Ya ${nombres.femenino ? "la" : "lo"} reporté`}
                  </button>
                  <Link className="btn btn-fantasma btn-sm" href={`${base}/${f.id}`}>
                    Editar
                  </Link>
                  <button
                    type="button"
                    className="btn btn-peligro btn-sm"
                    disabled={ocupada === f.id}
                    onClick={() => {
                      if (!window.confirm(`¿Borrar «${f.titulo}»? No se puede deshacer.`)) return;
                      actuar(f.id, () => borrar(f.id), `${mayuscula(nombres.singular)} borrad${a}.`);
                    }}
                  >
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

const mayuscula = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
