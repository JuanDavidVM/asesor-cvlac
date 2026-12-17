import type { Metadata } from "next";
import Link from "next/link";

import { BorrarCuenta } from "@/components/cuenta/borrar-cuenta";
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
    <div className="contenedor pila" style={{ maxWidth: 760 }}>
      <div className="encabezado" style={{ marginBottom: 0 }}>
        <div>
          <h1>Mi cuenta y datos</h1>
          <p>
            Lo que Trayecta guarda de ti y cómo controlarlo. Detalle en la{" "}
            <Link href={RUTA_POLITICA}>política de tratamiento de datos</Link>.
          </p>
        </div>
      </div>

      <section className="panel pila" aria-labelledby="c-autorizacion">
        <h2 id="c-autorizacion" style={{ fontSize: 16 }}>
          Autorización
        </h2>
        {!r.ok ? (
          <Aviso tipo="error">{r.mensaje}</Aviso>
        ) : r.datos.autorizacion ? (
          <p>
            Autorizaste el tratamiento de tus datos el {fechaCorta(r.datos.autorizacion.aceptadaEn)},{" "}
            {MEDIO[r.datos.autorizacion.medio]}, con la política versión {r.datos.autorizacion.version}. Si quieres revocarla,
            borra tu cuenta: sin autorización no podemos guardar tu información.
          </p>
        ) : (
          <p>No consta tu autorización de la política vigente.</p>
        )}
      </section>

      <section className="panel pila" aria-labelledby="c-descargar">
        <h2 id="c-descargar" style={{ fontSize: 16 }}>
          Descargar mis datos
        </h2>
        <p>
          Un archivo JSON con tu cuenta, tu perfil, todos tus registros, recordatorios, la lista de tus evidencias y tus
          autorizaciones. Los archivos de evidencias se descargan uno a uno desde Evidencias.
        </p>
        <DescargarDatos />
      </section>

      <section className="panel pila" aria-labelledby="c-borrar">
        <h2 id="c-borrar" style={{ fontSize: 16 }}>
          Borrar mi cuenta
        </h2>
        <BorrarCuenta />
      </section>
    </div>
  );
}
