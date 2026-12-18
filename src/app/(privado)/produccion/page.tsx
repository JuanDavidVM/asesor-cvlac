import type { Metadata } from "next";
import Link from "next/link";

import { Aviso } from "@/components/ui";
import { listarProductos } from "@/features/productos/acciones";

import { ListaProductos } from "./lista";

export const metadata: Metadata = { title: "Producción" };
export const dynamic = "force-dynamic";

/** La producción del catálogo de CvLAC (Entrega 5), por familia y con su checklist. */
export default async function ProduccionPage({ searchParams }: { searchParams: Promise<{ guardado?: string }> }) {
  const { guardado } = await searchParams;
  const r = await listarProductos();
  return (
    <div className="contenedor">
      <div className="encabezado">
        <div>
          <h1>Producción</h1>
          <p>Eventos científicos, boletines, libros de divulgación y el resto de productos de CvLAC, con lo que les falta para cargarlos.</p>
        </div>
        <Link className="btn btn-primario" href="/produccion/nuevo">
          Nuevo producto
        </Link>
      </div>
      {r.ok ? (
        <ListaProductos productos={r.datos.productos} resumen={r.datos.resumen} guardado={guardado ?? null} />
      ) : (
        <Aviso tipo="error">{r.mensaje}</Aviso>
      )}
    </div>
  );
}
