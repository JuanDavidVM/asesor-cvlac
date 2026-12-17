"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { BorrarCuenta } from "@/components/cuenta/borrar-cuenta";
import { CasillaAutorizacion } from "@/components/cuenta/casilla-autorizacion";
import { Aviso } from "@/components/ui";
import { cerrarSesion } from "@/features/auth/acciones";
import { confirmarAutorizacion } from "@/features/cuenta/acciones";
import { RUTA_POLITICA } from "@/features/cuenta/politica";

import { Sello } from "../piezas";

export function FormularioAutorizacion() {
  const router = useRouter();
  const [pendiente, iniciar] = useTransition();
  const [error, setError] = useState<{ mensaje: string; errores: Record<string, string[]> } | null>(null);

  function enviar(f: FormData) {
    setError(null);
    iniciar(async () => {
      const r = await confirmarAutorizacion({ autoriza: f.get("autoriza") });
      if (r.ok) {
        router.replace("/inicio");
        router.refresh();
        return;
      }
      setError({ mensaje: r.mensaje, errores: r.errores });
    });
  }

  function salir() {
    iniciar(async () => {
      await cerrarSesion();
      router.replace("/acceso?aviso=salida");
      router.refresh();
    });
  }

  return (
    <>
      <Sello />
      <h1>Antes de seguir</h1>
      <p className="bajada">
        Para guardar tu trayectoria necesitamos tu autorización para tratar tus datos. Lee la{" "}
        <Link href={RUTA_POLITICA} target="_blank" rel="noopener">
          política de tratamiento de datos
        </Link>
        : qué guardamos, para qué, con qué proveedores y cómo ejercer tus derechos.
      </p>
      <form action={enviar} className="acceso-campos" noValidate>
        <CasillaAutorizacion errores={error?.errores.autoriza} />
        {error && !Object.keys(error.errores).length ? <Aviso tipo="error">{error.mensaje}</Aviso> : null}
        <button type="submit" className="btn btn-primario btn-bloque acceso-boton" disabled={pendiente}>
          {pendiente ? "Guardando…" : "Continuar"}
        </button>
      </form>
      <p className="separador">¿No quieres autorizar?</p>
      <button type="button" className="btn btn-secundario btn-bloque" onClick={salir} disabled={pendiente}>
        Cerrar sesión
      </button>
      <details className="autorizacion-borrar">
        <summary>Borrar mi cuenta y lo que haya guardado</summary>
        <BorrarCuenta />
      </details>
    </>
  );
}
