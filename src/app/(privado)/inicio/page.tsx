import type { Metadata } from "next";
import Link from "next/link";

import { Aviso, PildoraEstado } from "@/components/ui";
import { listarExperiencia } from "@/features/experiencia/acciones";
import { listarFormacion } from "@/features/formacion/acciones";
import { listarIdiomas } from "@/features/idiomas/acciones";
import { listarLineas } from "@/features/lineas/acciones";
import { consultarPerfil } from "@/features/perfil/acciones";
import { listarPublicaciones } from "@/features/publicaciones/acciones";
import { NOMBRES_TIPO } from "@/features/publicaciones/tipos";
import { listarProyectos } from "@/features/proyectos/acciones";

import { SECCIONES_TRAYECTORIA } from "../trayectoria/secciones";

export const metadata: Metadata = { title: "Inicio" };
export const dynamic = "force-dynamic";

/**
 * Resumen: estado del checklist de publicaciones, lo que falta para cargar en
 * CvLAC, la trayectoria y lo que conviene completar del perfil. Cada operación comprueba la
 * sesión por su cuenta, además del layout.
 */
export default async function InicioPage() {
  const [publicaciones, perfil, lineas, ...trayectoria] = await Promise.all([
    listarPublicaciones(),
    consultarPerfil(),
    listarLineas(),
    listarFormacion(),
    listarExperiencia(),
    listarProyectos(),
    listarIdiomas(),
  ]);
  const secciones = SECCIONES_TRAYECTORIA.map((s, i) => {
    const r = trayectoria[i];
    return { ...s, resumen: r?.ok ? r.datos.resumen : null };
  });

  if (!publicaciones.ok) {
    return (
      <div className="contenedor">
        <Aviso tipo="error">{publicaciones.mensaje}</Aviso>
      </div>
    );
  }

  const { resumen } = publicaciones.datos;
  const pendientes = publicaciones.datos.publicaciones
    .filter((p) => p.checklist.estado === "pendiente")
    .slice(0, 6);

  const nombre = perfil.ok ? perfil.datos.perfil.nombre.split(/\s+/)[0] : "";
  const sugerenciasPerfil: { texto: string; href: string }[] = [];
  if (perfil.ok) {
    const p = perfil.datos.perfil;
    if (!p.nombreCitaciones) sugerenciasPerfil.push({ texto: "Nombre en citaciones bibliográficas", href: "/perfil#citaciones" });
    if (p.areasConocimiento.length === 0) sugerenciasPerfil.push({ texto: "Áreas de conocimiento", href: "/perfil#areas" });
    if (!p.enlaces.orcid) sugerenciasPerfil.push({ texto: "Tu ORCID", href: "/perfil#enlaces" });
    if (!p.aportes) sugerenciasPerfil.push({ texto: "Aportes y contribuciones", href: "/perfil#aportes" });
  }
  if (lineas.ok && lineas.datos.lineas.length === 0) {
    sugerenciasPerfil.push({ texto: "Al menos una línea de investigación", href: "/perfil#lineas" });
  }

  const tarjetas = [
    { clave: "todas", valor: resumen.total, texto: "Publicaciones" },
    { clave: "pendiente", valor: resumen.pendiente, texto: "Les falta algo para CvLAC" },
    { clave: "preparado", valor: resumen.preparado, texto: "Listas para cargar" },
    { clave: "reportado", valor: resumen.reportado, texto: "Ya están en CvLAC" },
  ];

  return (
    <div className="contenedor">
      <div className="encabezado">
        <div>
          <h1>
            Hola{nombre ? <>, <span className="saludo">{nombre}</span></> : null}
          </h1>
          <p>Esto es lo que tienes listo y lo que te falta para cargar tu producción en CvLAC.</p>
        </div>
        <Link className="btn btn-primario" href="/publicaciones/nueva">
          Nueva publicación
        </Link>
      </div>

      <div className="kpis-4">
        {tarjetas.map((t) => (
          <Link
            key={t.clave}
            className="kpi-tarjeta"
            href={t.clave === "todas" ? "/publicaciones" : `/publicaciones?estado=${t.clave}`}
          >
            <strong>{t.valor}</strong>
            <span>{t.texto}</span>
          </Link>
        ))}
      </div>

      <div className="inicio-rejilla">
        <section className="panel" aria-labelledby="i-falta">
          <div className="seccion-titulo">
            <h2 id="i-falta">Lo que falta para CvLAC</h2>
            {resumen.pendiente > pendientes.length ? (
              <Link href="/publicaciones?estado=pendiente">Ver todas</Link>
            ) : null}
          </div>
          {resumen.total === 0 ? (
            <div className="vacio">
              <p>Aún no tienes publicaciones.</p>
              <Link className="btn btn-secundario" href="/publicaciones/nueva">
                Registrar la primera
              </Link>
            </div>
          ) : pendientes.length === 0 ? (
            <p className="muted">Nada pendiente: todas tus publicaciones tienen lo que CvLAC exige.</p>
          ) : (
            <ul className="lista-simple">
              {pendientes.map((p) => (
                <li key={p.id}>
                  <div className="crece">
                    <Link href={`/publicaciones/${p.id}`}>
                      <b>{p.titulo}</b>
                    </Link>
                    <div className="sutil">
                      {NOMBRES_TIPO[p.tipo]} · {p.anio}
                    </div>
                    <div className="chips" style={{ marginTop: 6 }}>
                      {p.checklist.faltantes
                        .filter((f) => f.obligatorio)
                        .map((f) => (
                          <span key={f.campo} className="faltante">
                            Falta: {f.etiqueta}
                          </span>
                        ))}
                    </div>
                  </div>
                  <PildoraEstado estado={p.checklist.estado} />
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="panel" aria-labelledby="i-perfil">
          <div className="seccion-titulo">
            <h2 id="i-perfil">Tu perfil CvLAC</h2>
            <Link href="/perfil">Editar</Link>
          </div>
          {sugerenciasPerfil.length === 0 ? (
            <p className="muted">Tu perfil tiene los datos generales que usa CvLAC.</p>
          ) : (
            <>
              <p className="muted">Conviene completar:</p>
              <ul className="checklist">
                {sugerenciasPerfil.map((s) => (
                  <li key={s.href}>
                    <span className="check check-no" aria-hidden="true">
                      !
                    </span>
                    <Link href={s.href}>{s.texto}</Link>
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>

        <section className="panel" aria-labelledby="i-trayectoria">
          <div className="seccion-titulo">
            <h2 id="i-trayectoria">Tu trayectoria</h2>
            <Link href="/trayectoria">Ver resumen</Link>
          </div>
          <ul className="lista-simple">
            {secciones.map((s) => (
              <li key={s.href}>
                <div className="crece">
                  <Link href={s.href}>
                    <b>{s.nombre}</b>
                  </Link>
                  <div className="sutil">
                    {!s.resumen
                      ? "No se pudo cargar."
                      : s.resumen.total === 0
                        ? "Nada registrado aún."
                        : `${s.resumen.total} en total · ${s.resumen.pendiente} con algo pendiente`}
                  </div>
                </div>
                {s.resumen && s.resumen.total === 0 ? (
                  <Link className="btn btn-secundario btn-sm" href={`${s.href}/nueva`}>
                    {s.nuevo}
                  </Link>
                ) : null}
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
