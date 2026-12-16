import type { Metadata } from "next";
import Link from "next/link";

import { Aviso, PildoraEstado } from "@/components/ui";
import type { Checklist, ResumenChecklist } from "@/features/comun/checklist";
import { listarExperiencia } from "@/features/experiencia/acciones";
import { listarFormacion } from "@/features/formacion/acciones";
import { listarIdiomas } from "@/features/idiomas/acciones";
import { listarProyectos } from "@/features/proyectos/acciones";

import { SECCIONES_TRAYECTORIA } from "./secciones";

export const metadata: Metadata = { title: "Trayectoria" };
export const dynamic = "force-dynamic";

interface Seccion {
  href: string;
  nombre: string;
  nuevo: string;
  resumen: ResumenChecklist;
  pendientes: { id: string; titulo: string; checklist: Checklist }[];
}

/**
 * Resumen de la Entrega 2: cuánto hay en cada sección y qué le falta para
 * CvLAC. Cada operación comprueba la sesión por su cuenta.
 */
export default async function TrayectoriaPage() {
  const [formacion, experiencia, proyectos, idiomas] = await Promise.all([
    listarFormacion(),
    listarExperiencia(),
    listarProyectos(),
    listarIdiomas(),
  ]);
  const fallo = [formacion, experiencia, proyectos, idiomas].find((r) => !r.ok);
  if (fallo && !fallo.ok) return <Aviso tipo="error">{fallo.mensaje}</Aviso>;
  if (!formacion.ok || !experiencia.ok || !proyectos.ok || !idiomas.ok) return null;

  const registros = [
    formacion.datos.formaciones.map((f) => ({ id: f.id, titulo: f.titulo, checklist: f.checklist })),
    experiencia.datos.experiencias.map((e) => ({ id: e.id, titulo: e.institucion, checklist: e.checklist })),
    proyectos.datos.proyectos.map((p) => ({ id: p.id, titulo: p.titulo, checklist: p.checklist })),
    idiomas.datos.idiomas.map((i) => ({ id: i.id, titulo: i.idioma, checklist: i.checklist })),
  ];
  const resumenes = [formacion.datos.resumen, experiencia.datos.resumen, proyectos.datos.resumen, idiomas.datos.resumen];
  const secciones: Seccion[] = SECCIONES_TRAYECTORIA.map((s, i) => ({
    ...s,
    resumen: resumenes[i]!,
    pendientes: registros[i]!.filter((r) => r.checklist.estado === "pendiente"),
  }));

  return (
    <>
      <div className="encabezado">
        <div>
          <h1>Trayectoria</h1>
          <p>Formación, experiencia, proyectos e idiomas: lo que tienes listo y lo que falta para cargarlo en CvLAC.</p>
        </div>
      </div>
      <div className="secciones-trayectoria">
        {secciones.map((s) => (
          <section key={s.href} className="panel pila" aria-labelledby={`t-${s.href}`}>
            <div className="seccion-titulo">
              <h2 id={`t-${s.href}`}>
                <Link href={s.href}>{s.nombre}</Link>
              </h2>
              <Link className="btn btn-secundario btn-sm" href={`${s.href}/nueva`}>
                {s.nuevo}
              </Link>
            </div>
            {s.resumen.total === 0 ? (
              <p className="muted">Aún no hay nada registrado.</p>
            ) : (
              <p className="muted">
                Total: {s.resumen.total} · Pendientes: {s.resumen.pendiente} · Listos para cargar: {s.resumen.preparado} · Ya
                en CvLAC: {s.resumen.reportado}
              </p>
            )}
            {s.pendientes.length ? (
              <ul className="lista-simple">
                {s.pendientes.slice(0, 4).map((r) => (
                  <li key={r.id}>
                    <div className="crece">
                      <Link href={`${s.href}/${r.id}`}>
                        <b>{r.titulo}</b>
                      </Link>
                      <div className="sutil">
                        Falta:{" "}
                        {r.checklist.faltantes
                          .filter((f) => f.obligatorio)
                          .map((f) => f.etiqueta.toLowerCase())
                          .join(", ")}
                      </div>
                    </div>
                    <PildoraEstado estado={r.checklist.estado} />
                  </li>
                ))}
              </ul>
            ) : null}
            {s.pendientes.length > 4 ? <Link href={s.href}>Ver {s.pendientes.length - 4} más</Link> : null}
          </section>
        ))}
      </div>
    </>
  );
}
