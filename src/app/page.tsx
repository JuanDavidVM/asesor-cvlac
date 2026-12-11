import Link from "next/link";
import { redirect } from "next/navigation";

import { Logo } from "@/components/ui";
import { sesionOpcionalEnRuta } from "@/server/auth/guardia";

export const dynamic = "force-dynamic";

/**
 * Entrada de la aplicación. Con sesión verificada lleva al inicio; sin ella,
 * presenta Trayecta y lleva al acceso.
 *
 * La portada completa de la maqueta queda para cuando la aplicación tenga las
 * secciones que anuncia.
 */
export default async function Entrada() {
  const sesion = await sesionOpcionalEnRuta();
  if (sesion?.correoVerificado) redirect("/inicio");

  return (
    <main className="contenedor" style={{ maxWidth: 720, paddingTop: 72, paddingBottom: 72 }}>
      <Logo />
      <h1 style={{ fontSize: 44, fontWeight: 650, letterSpacing: "-0.03em", marginTop: 40, lineHeight: 1.1 }}>
        Tu trayectoria, lista para <span className="saludo">CvLAC</span>
      </h1>
      <p style={{ fontSize: 18, color: "var(--gris)", marginTop: 16, maxWidth: "52ch" }}>
        Registra tus publicaciones con los campos que pide CvLAC, mira qué te falta antes de cargarlas y
        marca lo que ya reportaste.
      </p>
      <div className="fila" style={{ marginTop: 28 }}>
        <Link className="btn btn-primario" href="/crear-cuenta">
          Crear cuenta
        </Link>
        <Link className="btn btn-secundario" href="/acceso">
          Ingresar
        </Link>
      </div>
      <p className="sutil" style={{ marginTop: 40 }}>
        Trayecta no publica en CvLAC: prepara cada registro para que tú lo copies.
      </p>
    </main>
  );
}
