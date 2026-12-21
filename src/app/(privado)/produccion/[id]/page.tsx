import type { Metadata } from "next";
import Link from "next/link";

import { ApoyosRegistro } from "@/components/registros/apoyos-registro";
import { Aviso, PildoraEstado } from "@/components/ui";
import { consultarProducto } from "@/features/productos/acciones";
import { TIPOS_CON_BOT } from "@/features/productos/bot-cvlac";
import { tipoProducto, tiposHijos } from "@/features/productos/catalogo";

import { FormularioProducto } from "../formulario";
import { ExportarBot } from "./bot-cvlac";

export const metadata: Metadata = { title: "Producto" };
export const dynamic = "force-dynamic";

/**
 * Ficha de un producto: su formulario, los productos que van dentro (como los
 * de un evento), sus evidencias y recordatorios. El `id` solo abre un producto
 * propio: la consulta filtra por la cuenta de la sesión.
 */
export default async function ProductoPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ guardado?: string }>;
}) {
  const { id } = await params;
  const { guardado } = await searchParams;
  const r = await consultarProducto(id);
  if (!r.ok) {
    return (
      <div className="contenedor pila" style={{ maxWidth: 640 }}>
        <Aviso tipo="error">{r.mensaje}</Aviso>
        <Link href="/produccion">Volver a producción</Link>
      </div>
    );
  }

  const { producto, hijos } = r.datos;
  const tipo = tipoProducto(producto.tipo);
  if (!tipo) {
    return (
      <div className="contenedor pila" style={{ maxWidth: 640 }}>
        <Aviso tipo="error">Este tipo de producto ya no está en el catálogo. Sus datos siguen guardados; descárgalos desde «Mi cuenta y datos».</Aviso>
        <Link href="/produccion">Volver a producción</Link>
      </div>
    );
  }
  const tiposDentro = tiposHijos(tipo.clave);
  const volver = producto.padreId ? `/produccion/${producto.padreId}` : "/produccion";

  return (
    <div className="contenedor">
      <div className="encabezado">
        <div>
          <h1>{producto.titulo}</h1>
          <p>
            {tipo.nombre}
            {producto.padreId ? (
              <>
                {" · "}
                <Link href={volver}>volver a su {tipoProducto(tipo.dentroDe ?? "")?.nombre.toLowerCase() ?? "producto"}</Link>
              </>
            ) : null}
          </p>
        </div>
      </div>
      {guardado ? (
        <div style={{ marginBottom: 14 }}>
          <Aviso tipo="ok">{guardado === producto.id ? "Cambios guardados." : "Producto guardado."}</Aviso>
        </div>
      ) : null}

      <FormularioProducto key={producto.actualizadoEn.toISOString()} tipo={tipo.clave} producto={producto} volver={`/produccion/${producto.id}`} />

      {tiposDentro.length ? (
        <section className="panel pila" style={{ marginTop: 20 }} aria-labelledby="p-hijos">
          <div className="seccion-titulo">
            <h2 id="p-hijos">Productos del {tipo.nombre.toLowerCase()}</h2>
          </div>
          <p className="sutil">En CvLAC se registran dentro del {tipo.nombre.toLowerCase()}, después de guardarlo.</p>
          {hijos.length ? (
            <ul className="registros pub-lista">
              {hijos.map((h) => (
                <li key={h.id} className="registro pub-fila" data-resaltada={h.id === guardado || undefined}>
                  <div className="pub-datos">
                    <Link href={`/produccion/${h.id}`} className="pub-titulo">
                      {h.titulo}
                    </Link>
                    <div className="sutil">{tipoProducto(h.tipo)?.nombre ?? h.tipo}</div>
                  </div>
                  <PildoraEstado estado={h.checklist.estado} />
                </li>
              ))}
            </ul>
          ) : (
            <p className="muted">Aún no tiene productos.</p>
          )}
          <div className="fila">
            {tiposDentro.map((t) => (
              <Link key={t.clave} className="btn btn-secundario btn-sm" href={`/produccion/nuevo?tipo=${t.clave}&padre=${producto.id}`}>
                Añadir {t.nombre.toLowerCase()}
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      {(TIPOS_CON_BOT as readonly string[]).includes(tipo.clave) ? <ExportarBot id={producto.id} /> : null}

      <ApoyosRegistro tipo="producto" id={producto.id} />
    </div>
  );
}
