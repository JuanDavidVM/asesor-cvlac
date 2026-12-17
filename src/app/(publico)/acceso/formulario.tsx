"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { Aviso } from "@/components/ui";
import { iniciarSesion } from "@/features/auth/acciones";

import { CampoAcceso, CampoContrasena, Privacidad, Sello } from "../piezas";

const AVISOS: Record<string, string> = {
  restablecida: "Listo, tu contraseña cambió. Ingresa con la nueva.",
  salida: "Cerraste sesión. Hasta pronto.",
  borrada: "Tu cuenta y tus datos se borraron.",
};

export function FormularioIngreso({ correoInicial, aviso }: { correoInicial: string; aviso?: string | undefined }) {
  const router = useRouter();
  const [pendiente, iniciar] = useTransition();
  const [correo, setCorreo] = useState(correoInicial);
  const [error, setError] = useState<{ mensaje: string; errores: Record<string, string[]>; sinVerificar: boolean } | null>(null);

  function enviar(formulario: FormData) {
    setError(null);
    iniciar(async () => {
      const r = await iniciarSesion({ correo: formulario.get("correo"), contrasena: formulario.get("contrasena") });
      if (r.ok) {
        router.replace("/inicio");
        router.refresh();
        return;
      }
      setError({ mensaje: r.mensaje, errores: r.errores, sinVerificar: /verificar tu correo/i.test(r.mensaje) });
    });
  }

  return (
    <>
      <Sello />
      <h1>Ingresar</h1>
      <p className="bajada">Usa el correo con el que creaste tu cuenta.</p>

      {aviso && AVISOS[aviso] ? (
        <div style={{ marginTop: 20 }}>
          <Aviso tipo="ok">{AVISOS[aviso]}</Aviso>
        </div>
      ) : null}

      <form action={enviar} className="acceso-campos" noValidate>
        <CampoAcceso
          etiqueta="Correo"
          name="correo"
          icono="correo"
          type="email"
          autoComplete="email"
          inputMode="email"
          placeholder="nombre@uniajc.edu.co"
          required
          value={correo}
          onChange={(e) => setCorreo(e.target.value)}
          errores={error?.errores.correo}
        />
        <div>
          <CampoContrasena errores={error?.errores.contrasena} />
          <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 8 }}>
            <Link href={`/recuperar${correo ? `?correo=${encodeURIComponent(correo)}` : ""}`} style={{ fontSize: 13 }}>
              ¿Olvidaste tu contraseña?
            </Link>
          </div>
        </div>

        {error && !Object.keys(error.errores).length ? (
          <Aviso tipo="error">
            <span>
              {error.mensaje}
              {error.sinVerificar ? (
                <>
                  {" "}
                  <Link href={`/verificar-correo?correo=${encodeURIComponent(correo)}`}>Verificar ahora</Link>
                </>
              ) : null}
            </span>
          </Aviso>
        ) : null}

        <button type="submit" className="btn btn-primario btn-bloque acceso-boton" disabled={pendiente}>
          {pendiente ? "Ingresando…" : "Ingresar"}
        </button>
      </form>

      <p className="separador">¿Primera vez en Trayecta?</p>
      <Link href="/crear-cuenta" className="btn btn-secundario btn-bloque">
        Crear cuenta
      </Link>
      <Privacidad />
    </>
  );
}
