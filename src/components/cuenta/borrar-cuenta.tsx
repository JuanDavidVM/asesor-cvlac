"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { Aviso, Campo } from "@/components/ui";
import { borrarCuenta } from "@/features/cuenta/acciones";
import { DIAS_RESPALDO, FRASE_BORRADO } from "@/features/cuenta/politica";

/** Borrar la cuenta con todo lo suyo. Pide la contraseña y escribir la frase. */
export function BorrarCuenta() {
  const router = useRouter();
  const [pendiente, iniciar] = useTransition();
  const [error, setError] = useState<{ mensaje: string; errores: Record<string, string[]> } | null>(null);

  function enviar(f: FormData) {
    setError(null);
    iniciar(async () => {
      const r = await borrarCuenta({ contrasena: f.get("contrasena"), confirmacion: f.get("confirmacion") });
      if (r.ok) {
        router.replace("/acceso?aviso=borrada");
        router.refresh();
        return;
      }
      setError({ mensaje: r.mensaje, errores: r.errores });
    });
  }

  return (
    <form action={enviar} className="pila" noValidate>
      <p>
        Se borran tu cuenta, tu perfil, tus registros, recordatorios y archivos. No se puede deshacer. Las copias de
        seguridad cifradas los conservan como mucho {DIAS_RESPALDO} días y después desaparecen.
      </p>
      <Campo etiqueta="Tu contraseña" name="contrasena" type="password" autoComplete="current-password" required errores={error?.errores.contrasena} />
      <Campo
        etiqueta={`Escribe «${FRASE_BORRADO}» para confirmar`}
        name="confirmacion"
        autoComplete="off"
        required
        errores={error?.errores.confirmacion}
      />
      {error && !Object.keys(error.errores).length ? <Aviso tipo="error">{error.mensaje}</Aviso> : null}
      <div>
        <button type="submit" className="btn btn-peligro" disabled={pendiente}>
          {pendiente ? "Borrando…" : "Borrar mi cuenta y mis datos"}
        </button>
      </div>
    </form>
  );
}
