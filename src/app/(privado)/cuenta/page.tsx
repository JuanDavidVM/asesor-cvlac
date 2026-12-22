import type { Metadata } from "next";
import Link from "next/link";

import { BorrarCuenta } from "@/components/cuenta/borrar-cuenta";
import { Icono } from "@/components/iconos";
import { Aviso, fechaCorta } from "@/components/ui";
import { consultarAutorizacion } from "@/features/cuenta/acciones";
import { RUTA_POLITICA } from "@/features/cuenta/politica";

import { DescargarDatos } from "./descargar";

export const metadata: Metadata = { title: "Mi cuenta y datos" };
export const dynamic = "force-dynamic";

const MEDIO = { registro: "al crear la cuenta", pantalla: "al entrar a la app" } as const;

/** Derechos del titular (Ley 1581): prueba de la autorización, copia de los datos y borrado. */
export default async function CuentaPage() {
  const r = await consultarAutorizacion();
  return (
    <div className="contenedor">
      <div className="encabezado">
        <h1>Mi cuenta y mis datos</h1>
        <Link href="/perfil" className="btn btn-fantasma">
          <Icono nombre="volver" tamano={17} />
          Mi perfil
        </Link>
      </div>
      <div className="cuenta">
        <section aria-labelledby="c-autorizacion">
          <h2 id="c-autorizacion">Autorización</h2>
          {!r.ok ? (
            <Aviso tipo="error">{r.mensaje}</Aviso>
          ) : r.datos.autorizacion ? (
            <p>
              Autorizaste el tratamiento de tus datos el {fechaCorta(r.datos.autorizacion.aceptadaEn)}, {MEDIO[r.datos.autorizacion.medio]}. Para revocarla, borra tu cuenta: sin ella no podemos guardar tu información.
            </p>
          ) : (
            <p>No consta tu autorización de la política vigente.</p>
          )}
          <Link href={RUTA_POLITICA} className="btn btn-fantasma btn-sm" style={{ marginLeft: -12 }}>Leer la política de datos</Link>
        </section>
        <section aria-labelledby="c-descargar">
          <h2 id="c-descargar">Llevarme mis datos</h2>
          <p>Un archivo con tu cuenta, tu perfil, tus registros, tus recordatorios y la lista de tus soportes. Los archivos se descargan desde cada registro.</p>
          <DescargarDatos />
        </section>
        <section aria-labelledby="c-borrar">
          <h2 id="c-borrar">Borrar mi cuenta</h2>
          <BorrarCuenta />
        </section>
      </div>
    </div>
  );
}
