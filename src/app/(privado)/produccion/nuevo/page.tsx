import type { Metadata } from "next";
import Link from "next/link";

import { Aviso } from "@/components/ui";
import { consultarProducto } from "@/features/productos/acciones";
import { tipoProducto, tiposPorFamilia, type TipoProducto } from "@/features/productos/catalogo";

import { FormularioProducto } from "../formulario";

export const metadata: Metadata = { title: "Nuevo producto" };
export const dynamic = "force-dynamic";

/** La ruta de CvLAC sin la familia, que ya es el título de la sección. */
const sinFamilia = (ruta: string, familia: string) => (ruta.startsWith(`${familia} › `) ? ruta.slice(familia.length + 3) : ruta);

/** Lo que va bajo el nombre en la tarjeta; nada si la ruta solo repite el nombre. */
function subtitulo(tipo: TipoProducto, familia: string): string | null {
  if (tipo.hijos?.length) return "Con sus productos dentro, como en CvLAC";
  const ruta = sinFamilia(tipo.ruta, familia);
  return ruta.toLowerCase() === tipo.nombre.toLowerCase() ? null : ruta;
}

/**
 * Sin `?tipo`, se elige el tipo por familia. Un tipo que va dentro de otro
 * (como el póster de un evento) llega con `?padre=` y solo se acepta si ese
 * producto es propio y del tipo correcto; el servidor lo vuelve a comprobar al
 * guardar.
 */
export default async function NuevoProductoPage({ searchParams }: { searchParams: Promise<{ tipo?: string; padre?: string }> }) {
  const { tipo: clave, padre } = await searchParams;
  const tipo = clave ? tipoProducto(clave) : undefined;

  if (!tipo) {
    return (
      <div className="contenedor">
        <div className="encabezado">
          <div>
            <h1>Nuevo producto</h1>
            <p>Elige qué vas a registrar. Están como en el menú de CvLAC.</p>
          </div>
        </div>
        <div className="pila">
          {tiposPorFamilia().map((f) => (
            <section key={f.familia} className="panel" aria-labelledby={`n-${f.familia}`}>
              <h2 id={`n-${f.familia}`} style={{ fontSize: 16, marginBottom: 12 }}>
                {f.nombre}
              </h2>
              <div className="tipos">
                {f.tipos.map((t) => {
                  const sub = subtitulo(t, f.nombre);
                  return (
                    <Link key={t.clave} className="tipo-boton" href={`/produccion/nuevo?tipo=${t.clave}`}>
                      <b>{t.nombre}</b>
                      {sub ? <small>{sub}</small> : null}
                    </Link>
                  );
                })}
              </div>
              {f.familia === "bibliografica" ? (
                <p className="sutil" style={{ marginTop: 12 }}>
                  Artículos, libros y capítulos resultado de investigación, e informes de investigación, siguen en{" "}
                  <Link href="/publicaciones/nueva">Publicaciones</Link>. «Otro libro publicado» no está: CvLAC ya no deja crearlo.
                </p>
              ) : null}
            </section>
          ))}
        </div>
      </div>
    );
  }

  let padreId: string | null = null;
  let volver = "/produccion";
  if (tipo.dentroDe) {
    const r = padre ? await consultarProducto(padre) : null;
    if (!r?.ok || r.datos.producto.tipo !== tipo.dentroDe) {
      return (
        <div className="contenedor pila" style={{ maxWidth: 640 }}>
          <Aviso tipo="error">
            «{tipo.nombre}» se registra dentro de su {tipoProducto(tipo.dentroDe)?.nombre.toLowerCase()}. Ábrelo y
            añádelo desde allí.
          </Aviso>
          <Link href="/produccion">Volver a producción</Link>
        </div>
      );
    }
    padreId = r.datos.producto.id;
    volver = `/produccion/${padreId}`;
  }

  return (
    <div className="contenedor">
      <div className="encabezado">
        <div>
          <h1>Nuevo: {tipo.nombre.toLowerCase()}</h1>
          <p>{tipo.hijos?.length ? "Guárdalo y después añade sus productos, como en CvLAC." : "Lo que marque CvLAC con asterisco aparece en el checklist."}</p>
        </div>
        {padreId ? null : (
          <Link className="btn btn-fantasma" href="/produccion/nuevo">
            Cambiar tipo
          </Link>
        )}
      </div>
      <FormularioProducto tipo={tipo.clave} padreId={padreId} volver={volver} />
    </div>
  );
}
